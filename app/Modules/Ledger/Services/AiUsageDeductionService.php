<?php

declare(strict_types=1);

namespace App\Modules\Ledger\Services;

use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * AI 用量扣费流水服务：封装 ai_usage_deductions 表写入。
 *
 * 该表迁移归属 Ledger 模块；Wallet 模块监听 AiUsageRecorded 事件时
 * 通过本服务写入流水，避免跨模块裸表访问。
 */
final class AiUsageDeductionService
{
    /**
     * 写入一条 AI 用量扣费流水（须与扣款在同一事务内调用）。
     *
     * @param  string|null  $requestId  可选幂等键；同一 (user_id, request_id) 重复写入时
     *                                  捕获唯一约束异常并跳过，不中断事务。
     *                                  requestId 为 null 时不做幂等保护。
     */
    public function record(
        int $userId,
        int $providerId,
        float $cost,
        int $inputTokens,
        int $outputTokens,
        ?string $requestId = null,
    ): void {
        try {
            DB::table('ai_usage_deductions')->insert([
                'request_id' => $requestId,
                'user_id' => $userId,
                'provider_id' => $providerId,
                'cost' => $cost,
                'input_tokens' => $inputTokens,
                'output_tokens' => $outputTokens,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (UniqueConstraintViolationException) {
            Log::warning('ai_usage_deduction duplicate skipped', [
                'user_id' => $userId,
                'request_id' => $requestId,
            ]);
        }
    }
}
