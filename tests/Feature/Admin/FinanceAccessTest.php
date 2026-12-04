<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 财务接口的权限分离测试。
 *
 * 背景：EnsureIsFinance 中间件早已注册为 'finance' 别名，但历史上没有任何路由挂载它，
 * 导致任意管理员（is_admin=1）都能审批提现出账，财务与管理员职责分离形同虚设。
 * 本测试锁定 admin + finance 双层校验行为，防止中间件被误删或漏挂。
 */
class FinanceAccessTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(array $flags): User
    {
        return User::factory()->create(array_merge([
            'is_admin' => false,
            'is_finance' => false,
            'is_super_admin' => false,
            'is_active' => true,
        ], $flags));
    }

    public function test_plain_admin_cannot_access_finance_endpoints(): void
    {
        $admin = $this->makeUser(['is_admin' => true]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/finance/recharges')
            ->assertStatus(403);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/finance/withdrawals')
            ->assertStatus(403);
    }

    public function test_plain_admin_cannot_approve_or_reject_withdrawal(): void
    {
        $admin = $this->makeUser(['is_admin' => true]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/finance/withdrawals/1/approve')
            ->assertStatus(403);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/finance/withdrawals/1/reject', ['reject_reason' => 'test'])
            ->assertStatus(403);
    }

    public function test_finance_admin_can_access_finance_endpoints(): void
    {
        $finance = $this->makeUser(['is_admin' => true, 'is_finance' => true]);

        $this->actingAs($finance, 'sanctum')
            ->getJson('/api/v1/admin/finance/recharges')
            ->assertOk();

        $this->actingAs($finance, 'sanctum')
            ->getJson('/api/v1/admin/finance/withdrawals')
            ->assertOk();
    }

    public function test_super_admin_can_access_finance_endpoints(): void
    {
        $superAdmin = $this->makeUser(['is_admin' => true, 'is_super_admin' => true]);

        $this->actingAs($superAdmin, 'sanctum')
            ->getJson('/api/v1/admin/finance/recharges')
            ->assertOk();
    }

    public function test_non_admin_cannot_access_finance_endpoints(): void
    {
        $user = $this->makeUser([]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/admin/finance/recharges')
            ->assertStatus(403);
    }

    public function test_finance_flag_alone_without_admin_is_rejected(): void
    {
        // 只有 is_finance 而没有 is_admin 时，外层 admin 中间件应先拦下。
        // 这锁定了「两层都必须过」的语义，防止将来有人把 admin 层去掉。
        $financeOnly = $this->makeUser(['is_finance' => true]);

        $this->actingAs($financeOnly, 'sanctum')
            ->getJson('/api/v1/admin/finance/recharges')
            ->assertStatus(403);
    }
}
