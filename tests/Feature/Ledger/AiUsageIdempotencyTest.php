<?php

declare(strict_types=1);

namespace Tests\Feature\Ledger;

use App\Models\User;
use App\Modules\AiProvider\Contracts\AiExecutionContract;
use App\Modules\Ledger\Contracts\Events\AiUsageRecorded;
use App\Modules\Ledger\Contracts\LedgerContract;
use App\Modules\Wallet\Contracts\WalletContract;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * AI 扣费幂等键测试。
 *
 * 锁定 ai_usage_deductions 的 (user_id, request_id) 唯一索引行为：
 * 同一幂等键重复派发事件时只扣一次款、只写一条流水，且事务回滚不留脏数据。
 * 另验证网关 HTTP 入口的 Idempotency-Key 请求头确实透传到事件。
 */
final class AiUsageIdempotencyTest extends TestCase
{
    use RefreshDatabase;

    private function makeFundedUser(int $millis = 10000): User
    {
        $user = User::factory()->create(['is_active' => true]);
        app(WalletContract::class)->deposit($user, $millis, 'seed_'.$user->id);

        return $user;
    }

    private function dispatchUsage(int $userId, ?string $requestId, float $cost = 0.003): void
    {
        event(new AiUsageRecorded(
            userId: $userId,
            providerId: 1,
            cost: $cost,
            inputTokens: 10,
            outputTokens: 20,
            requestId: $requestId,
        ));
    }

    private function deductionCount(int $userId): int
    {
        return DB::table('ai_usage_deductions')->where('user_id', $userId)->count();
    }

    private function balanceOf(int $userId): int
    {
        return app(LedgerContract::class)->balance('user', $userId, 'balance');
    }

    public function test_same_request_id_deducts_only_once(): void
    {
        $user = $this->makeFundedUser();

        $this->dispatchUsage($user->id, 'req-fixed-001');
        $this->dispatchUsage($user->id, 'req-fixed-001');

        $this->assertSame(1, $this->deductionCount($user->id));
        // 0.003 元 ceil 到 3 毫，只扣一次 => 10000 - 3
        $this->assertSame(9997, $this->balanceOf($user->id));
    }

    public function test_duplicate_event_does_not_throw(): void
    {
        $user = $this->makeFundedUser();

        $this->dispatchUsage($user->id, 'req-no-throw');

        // 重复事件必须静默跳过，不能冒泡打断 AI 调用
        $this->dispatchUsage($user->id, 'req-no-throw');

        $this->assertSame(1, $this->deductionCount($user->id));
    }

    public function test_null_request_id_has_no_idempotency_protection(): void
    {
        $user = $this->makeFundedUser();

        $this->dispatchUsage($user->id, null);
        $this->dispatchUsage($user->id, null);

        $this->assertSame(2, $this->deductionCount($user->id));
        $this->assertSame(9994, $this->balanceOf($user->id));
    }

    public function test_same_request_id_across_users_both_deduct(): void
    {
        $alice = $this->makeFundedUser();
        $bob = $this->makeFundedUser();

        // 唯一索引是 (user_id, request_id)，跨用户不应互相拦
        $this->dispatchUsage($alice->id, 'shared-key');
        $this->dispatchUsage($bob->id, 'shared-key');

        $this->assertSame(1, $this->deductionCount($alice->id));
        $this->assertSame(1, $this->deductionCount($bob->id));
        $this->assertSame(9997, $this->balanceOf($alice->id));
        $this->assertSame(9997, $this->balanceOf($bob->id));
    }

    public function test_distinct_request_ids_deduct_separately(): void
    {
        $user = $this->makeFundedUser();

        $this->dispatchUsage($user->id, 'req-a');
        $this->dispatchUsage($user->id, 'req-b');

        $this->assertSame(2, $this->deductionCount($user->id));
        $this->assertSame(9994, $this->balanceOf($user->id));
    }

    public function test_gateway_header_propagates_idempotency_key(): void
    {
        $user = $this->makeFundedUser();

        $this->mock(AiExecutionContract::class, function ($mock): void {
            $mock->shouldReceive('execute')->andReturn([
                'provider' => ['id' => 1, 'name' => 'mock-p', 'display_name' => 'Mock P'],
                'content' => 'ok',
                'input_tokens' => 10,
                'output_tokens' => 20,
                'cost' => 0.003,
            ]);
        });

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/skills/gateway', ['prompt' => 'hi'], ['Idempotency-Key' => 'hdr-key-1'])
            ->assertOk();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/skills/gateway', ['prompt' => 'hi'], ['Idempotency-Key' => 'hdr-key-1'])
            ->assertOk();

        // 同一请求头重复提交，只应扣一次
        $this->assertSame(1, $this->deductionCount($user->id));
        $this->assertSame(9997, $this->balanceOf($user->id));
    }

    public function test_gateway_without_key_deducts_each_call(): void
    {
        $user = $this->makeFundedUser();

        $this->mock(AiExecutionContract::class, function ($mock): void {
            $mock->shouldReceive('execute')->andReturn([
                'provider' => ['id' => 1, 'name' => 'mock-p', 'display_name' => 'Mock P'],
                'content' => 'ok',
                'input_tokens' => 10,
                'output_tokens' => 20,
                'cost' => 0.003,
            ]);
        });

        $this->actingAs($user, 'sanctum')->postJson('/api/v1/skills/gateway', ['prompt' => 'hi'])->assertOk();
        $this->actingAs($user, 'sanctum')->postJson('/api/v1/skills/gateway', ['prompt' => 'hi'])->assertOk();

        $this->assertSame(2, $this->deductionCount($user->id));
        $this->assertSame(9994, $this->balanceOf($user->id));
    }
}
