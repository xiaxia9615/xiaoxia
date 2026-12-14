<?php

declare(strict_types=1);

namespace Tests\Feature\Ledger;

use App\Models\User;
use App\Modules\Ledger\Services\LedgerQueryService;
use App\Modules\Wallet\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LedgerAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_ledger_audit_passes_on_consistent_data(): void
    {
        $user = User::factory()->create();
        Wallet::create(['user_id' => $user->id, 'balance' => 0]);

        $query = app(LedgerQueryService::class);
        $accountId = $query->ensureAccount('user', $user->id, 'balance');
        $externalId = $query->ensureAccount('external', 0, 'external');
        
        // 模拟一笔 5000 的充值分录
        DB::table('ledger_entries')->insert([
            ['transaction_id' => 'tx-1', 'account_id' => $externalId, 'direction' => 'debit', 'amount' => 5000, 'biz_type' => 'test', 'biz_id' => 1],
            ['transaction_id' => 'tx-1', 'account_id' => $accountId, 'direction' => 'credit', 'amount' => 5000, 'biz_type' => 'test', 'biz_id' => 1],
        ]);
        
        // 同步钱包余额
        Wallet::where('user_id', $user->id)->update(['balance' => 5000]);

        $this->artisan('ledger:audit')
            ->expectsOutputToContain('✅ 对账完成，所有用户账实一致。')
            ->assertExitCode(0);
    }

    public function test_ledger_audit_fails_on_inconsistent_data(): void
    {
        $user = User::factory()->create();
        // 故意给钱包 5000，但不写账本（模拟历史遗留资损）
        Wallet::create(['user_id' => $user->id, 'balance' => 5000]);
        
        $query = app(LedgerQueryService::class);
        $query->ensureAccount('user', $user->id, 'balance');

        $this->artisan('ledger:audit')
            ->expectsOutputToContain('❌ 用户 ID ' . $user->id)
            ->assertExitCode(1);
    }
}
