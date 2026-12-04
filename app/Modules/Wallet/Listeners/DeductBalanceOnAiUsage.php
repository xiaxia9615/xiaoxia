<?php

declare(strict_types=1);

namespace App\Modules\Wallet\Listeners;

use App\Modules\Ledger\Contracts\Events\AiUsageRecorded;
use App\Modules\Ledger\Contracts\LedgerContract;
use App\Modules\User\Models\User;
use App\Modules\Wallet\Contracts\WalletContract;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

final readonly class DeductBalanceOnAiUsage
{
    public function __construct(
        private WalletContract $walletService,
        private LedgerContract $deductions,
    ) {}

    /**
     * AI 用量计费：经 WalletService::deduct 扣减用户余额（事务 + 悲观锁），
     * 同事务内写入扣费流水。
     *
     * 幂等保障：扣款与写流水在同一事务内，(user_id, request_id) 唯一索引冲突时
     * 整个事务回滚（扣款一并撤销），外层捕获后视为重复事件静默跳过。
     * 这样既不会重复扣款，也不会因重复事件让 AI 调用失败。
     *
     * 精度换算说明：
     * - 账本记账单位为毫（1 元 = 1000 毫），ledger_entries.amount 为整数存储；
     * - 事件携带的 cost 为浮点元（如 0.003 元），换算为 3 毫后可被整数精确表示，无精度丢失；
     * - 换算使用字符串定点运算（sprintf 后去小数点），避免二进制浮点误差；
     * - 换算结果向上取整到毫（ceil），保证平台不因舍入少收，单次误差不超过 1 毫（0.001 元）。
     */
    public function handle(AiUsageRecorded $event): void
    {
        $microMills = (int) preg_replace('/[^0-9]/', '', sprintf('%.6f', $event->cost));
        if ($microMills <= 0) {
            throw new RuntimeException('AI 用量扣费金额必须为正数，收到: '.$event->cost);
        }
        $millis = (int) ceil($microMills / 1000);

        try {
            DB::transaction(function () use ($event, $millis): void {
                $user = User::findOrFail($event->userId);

                $this->walletService->deduct(
                    $user,
                    $millis,
                    'ai_usage_'.Str::uuid()->toString(),
                );

                $this->deductions->recordAiUsage(
                    $event->userId,
                    $event->providerId,
                    $event->cost,
                    $event->inputTokens,
                    $event->outputTokens,
                    $event->requestId,
                );
            });
        } catch (UniqueConstraintViolationException) {
            // 同一 (user_id, request_id) 已扣费：事务已回滚，本次扣款未生效，视为幂等重复。
            Log::info('ai_usage_deduction duplicate event skipped', [
                'user_id' => $event->userId,
                'request_id' => $event->requestId,
            ]);
        }
    }
}
