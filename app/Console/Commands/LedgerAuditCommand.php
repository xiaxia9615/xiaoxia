<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class LedgerAuditCommand extends Command
{
    protected $signature = 'ledger:audit';
    protected $description = '对账：核对所有用户钱包余额与复式账本净额是否一致';

    public function handle(): int
    {
        $this->info('开始复式记账对账...');

        // 1. 检查全局借贷是否平衡
        $globalCredit = (int) DB::table('ledger_entries')->where('direction', 'credit')->sum('amount');
        $globalDebit  = (int) DB::table('ledger_entries')->where('direction', 'debit')->sum('amount');

        if ($globalCredit !== $globalDebit) {
            $this->error("❌ 全局借贷不平衡！Credit: {$globalCredit}, Debit: {$globalDebit}");
            return self::FAILURE;
        }
        $this->info("✅ 全局借贷平衡 (Credit = Debit = {$globalCredit})");

        // 2. 逐用户核对
        $userAccounts = DB::table('ledger_accounts')
            ->where('owner_type', 'user')
            ->where('account_type', 'balance')
            ->get();

        $errors = 0;
        $this->line('--------------------------------------------------');

        foreach ($userAccounts as $account) {
            $userId = $account->owner_id;
            $accountId = $account->id;

            $credit = (int) DB::table('ledger_entries')->where('account_id', $accountId)->where('direction', 'credit')->sum('amount');
            $debit  = (int) DB::table('ledger_entries')->where('account_id', $accountId)->where('direction', 'debit')->sum('amount');
            $expectedBalance = $credit - $debit;

            $wallet = DB::table('wallets')->where('user_id', $userId)->first();
            $actualBalance = $wallet ? (int) $wallet->balance : 0;

            if ($expectedBalance !== $actualBalance) {
                $this->error("❌ 用户 ID {$userId}: 账本净额 {$expectedBalance} ≠ 钱包余额 {$actualBalance} (差额 " . ($expectedBalance - $actualBalance) . ")");
                $errors++;
            }
        }

        $this->line('--------------------------------------------------');

        if ($errors > 0) {
            $this->error("对账完成，发现 {$errors} 个用户的账实不一致！");
            return self::FAILURE;
        }

        $this->info("✅ 对账完成，所有用户账实一致。");
        return self::SUCCESS;
    }
}
