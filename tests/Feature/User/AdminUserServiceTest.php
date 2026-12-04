<?php

declare(strict_types=1);

namespace Tests\Feature\User;

use App\Models\User;
use App\Modules\User\Services\AdminUserService;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use InvalidArgumentException;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

/**
 * AdminUserService 业务规则测试。
 *
 * 锁定两条防呆规则（避免管理员把自己锁在门外）：
 * 1. updateRole：不允许操作者移除自己的 admin 角色
 * 2. toggleActive：不允许操作者禁用自己
 */
final class AdminUserServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // spatie/permission 的角色需要显式创建，syncRoles/hasRole 才能工作
        Role::findOrCreate('admin', 'web');
        Role::findOrCreate('user', 'web');
    }

    private function service(): AdminUserService
    {
        return app(AdminUserService::class);
    }

    public function test_update_role_rejects_invalid_role(): void
    {
        $operator = User::factory()->create(['is_active' => true]);
        $target = User::factory()->create(['is_active' => true]);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('无效角色');

        $this->service()->updateRole($operator->id, $target->id, 'superuser');
    }

    public function test_update_role_rejects_self_demotion(): void
    {
        $operator = User::factory()->create(['is_active' => true]);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('不能移除自己的 admin 角色');

        $this->service()->updateRole($operator->id, $operator->id, 'user');
    }

    public function test_update_role_allows_self_keeping_admin(): void
    {
        $operator = User::factory()->create(['is_active' => true]);

        // 保持自己是 admin：不算降级，应当放行
        $this->service()->updateRole($operator->id, $operator->id, 'admin');

        $this->assertTrue($operator->fresh()->hasRole('admin'));
    }

    public function test_update_role_changes_other_user_role(): void
    {
        $operator = User::factory()->create(['is_active' => true]);
        $target = User::factory()->create(['is_active' => true]);

        $this->service()->updateRole($operator->id, $target->id, 'admin');

        $this->assertTrue($target->fresh()->hasRole('admin'));
    }

    public function test_toggle_active_rejects_self_disable(): void
    {
        $operator = User::factory()->create(['is_active' => true]);

        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('不能禁用自己');

        $this->service()->toggleActive($operator->id, $operator->id);
    }

    public function test_toggle_active_flips_other_user_state(): void
    {
        $operator = User::factory()->create(['is_active' => true]);
        $target = User::factory()->create(['is_active' => true]);

        $result = $this->service()->toggleActive($operator->id, $target->id);

        $this->assertFalse($result);
        $this->assertFalse((bool) $target->fresh()->is_active);
    }

    public function test_toggle_active_can_restore_banned_user(): void
    {
        $operator = User::factory()->create(['is_active' => true]);
        $target = User::factory()->create(['is_active' => false]);

        $result = $this->service()->toggleActive($operator->id, $target->id);

        $this->assertTrue($result);
        $this->assertTrue((bool) $target->fresh()->is_active);
    }

    public function test_find_user_throws_for_missing_id(): void
    {
        $this->expectException(ModelNotFoundException::class);

        $this->service()->findUser(999999);
    }
}
