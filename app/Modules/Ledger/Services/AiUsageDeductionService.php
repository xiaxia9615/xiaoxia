<?php

declare(strict_types=1);

namespace App\Modules\Ledger\Services;

use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

/**
 * AI 用量扣费流水服务：封装 ai_usage_deductions 表写入。
 *
 * 该表迁移归属 Ledger 模块；Wallet 模块监听 AiUsageRecorded 事件时
 * 通过本服务写入流水，避免跨模块裸表访问。
 *
 * 幂等语义：表上有 (user_id, request_id) 唯一索引。重复写入时必须让
 * UniqueConstraintViolationException 向上抛出——调用方的扣款与写流水在
 * 同一事务内，只有让异常中断事务才能把已执行的扣款一并回滚，避免
 * 『钱扣了但流水没写』的账实不符。调用方在事务外层捕获该异常并视为已处理。
 */
final class AiUsageDeductionService
{
    /**
     * 写入一条 AI 用量扣费流水（须与扣款在同一事务内调用）。
     *
     * @param  string|null  $requestId  幂等键；为 null 时不做幂等保护。
     *
     * @throws UniqueConstraintViolationException 同一 (user_id, request_id) 已存在时
     */
    public function record(
        int $userId,
        int $providerId,
        float $cost,
        int $inputTokens,
        int $outputTokens,
        ?string $requestId = null,
    ): void {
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
    }

    /**
     * 判断指定用户与幂等键是否已存在扣费流水。
     */
    public function existsByRequestId(int $userId, string $requestId): bool
    {
        return DB::table('ai_usage_deductions')
            ->where('user_id', $userId)
            ->where('request_id', $requestId)
            ->exists();
    }
}
