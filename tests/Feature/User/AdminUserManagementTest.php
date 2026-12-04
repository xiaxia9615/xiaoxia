<?php

declare(strict_types=1);

namespace Tests\Feature\User;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Admin 用户管理端点测试。
 *
 * 覆盖 4 个端点：用户列表、用户详情、角色编辑、封禁/解封。
 * 重点锁定两处防呆：SUPER_ADMIN_IDS=[1,2] 禁止改角色与封禁。
 */
final class AdminUserManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // 占位：SUPER_ADMIN_IDS=[1,2] 会命中自增的头两个 ID，
        // 先占用它们，避免被测用户落到 1/2 而误触发防呆分支。
        User::factory()->count(2)->create(['is_active' => true]);
    }

    /**
     * @param  array<string, mixed>  $flags
     */
    private function makeAdmin(array $flags = ['is_admin' => true]): User
    {
        return User::factory()->create(array_merge([
            'is_admin' => false,
            'is_finance' => false,
            'is_super_admin' => false,
            'is_active' => true,
        ], $flags));
    }

    public function test_admin_can_list_users(): void
    {
        $admin = $this->makeAdmin();

        $response = $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/users');

        $response->assertOk();
        $response->assertJsonPath('code', 0);
        $response->assertJsonStructure([
            'code',
            'msg',
            'data' => ['list', 'total', 'current_page', 'last_page', 'per_page'],
        ]);
    }

    public function test_non_admin_cannot_list_users(): void
    {
        $user = $this->makeAdmin(['is_admin' => false]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/admin/users')
            ->assertStatus(403);
    }

    public function test_admin_can_view_user_detail(): void
    {
        $admin = $this->makeAdmin();
        $target = User::factory()->create(['name' => 'detail-target', 'is_active' => true]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/users/'.$target->id);

        $response->assertOk();
        $response->assertJsonPath('code', 0);
        $response->assertJsonPath('data.id', $target->id);
        $response->assertJsonPath('data.name', 'detail-target');
    }

    public function test_view_nonexistent_user_returns_404(): void
    {
        $admin = $this->makeAdmin();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/users/999999')
            ->assertStatus(404);
    }

    public function test_admin_can_update_user_roles(): void
    {
        $admin = $this->makeAdmin();
        $target = User::factory()->create(['is_finance' => false, 'is_active' => true]);

        $response = $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/users/'.$target->id.'/roles', ['is_finance' => true]);

        $response->assertOk();
        $response->assertJsonPath('code', 0);
        $response->assertJsonPath('data.is_finance', true);
        $this->assertTrue((bool) $target->fresh()->is_finance);
    }

    public function test_cannot_update_super_admin_roles(): void
    {
        $admin = $this->makeAdmin();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/users/1/roles', ['is_admin' => false])
            ->assertStatus(403);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/users/2/roles', ['is_admin' => false])
            ->assertStatus(403);
    }

    public function test_admin_can_toggle_ban(): void
    {
        $admin = $this->makeAdmin();
        $target = User::factory()->create(['is_active' => true]);

        $response = $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/users/'.$target->id.'/ban');

        $response->assertOk();
        $response->assertJsonPath('data.is_active', false);
        $this->assertFalse((bool) $target->fresh()->is_active);
    }

    public function test_cannot_ban_super_admin(): void
    {
        $admin = $this->makeAdmin();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/users/1/ban')
            ->assertStatus(403);
    }

    public function test_toggle_nonexistent_user_returns_404(): void
    {
        $admin = $this->makeAdmin();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/v1/admin/users/999999/ban')
            ->assertStatus(404);
    }
}
