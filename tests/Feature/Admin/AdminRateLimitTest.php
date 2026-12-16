<?php

declare(strict_types=1);

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

/**
 * Admin 接口限流测试。
 *
 * 背景：admin 路由组历史上没有任何限流，拿到 Token 后可以无限刷后台接口。
 * 本测试锁定 throttle.user_or_ip:admin_per_minute 行为，防止限流中间件被误删或漏挂。
 */
class AdminRateLimitTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('admin_per_minute|user:1');
    }

    public function test_admin_endpoint_returns_429_when_exceeding_rate_limit(): void
    {
        // 临时把限制降到 2 次/分钟，方便测试
        config(['ratelimit.admin_per_minute' => 2]);

        $admin = User::factory()->create([
            'is_admin' => true,
            'is_active' => true,
        ]);

        // 第 1、2 次应该正常放行
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/dashboard/stats')
            ->assertStatus(200);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/dashboard/stats')
            ->assertStatus(200);

        // 第 3 次触发限流
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/dashboard/stats')
            ->assertStatus(429)
            ->assertJsonPath('code', 429);
    }

    public function test_different_admins_have_independent_rate_limits(): void
    {
        config(['ratelimit.admin_per_minute' => 1]);

        $adminA = User::factory()->create(['is_admin' => true, 'is_active' => true]);
        $adminB = User::factory()->create(['is_admin' => true, 'is_active' => true]);

        // Admin A 打满 1 次
        $this->actingAs($adminA, 'sanctum')
            ->getJson('/api/v1/admin/dashboard/stats')
            ->assertStatus(200);

        // Admin A 再打，应该被限流
        $this->actingAs($adminA, 'sanctum')
            ->getJson('/api/v1/admin/dashboard/stats')
            ->assertStatus(429);

        // Admin B 是独立 key，不受影响
        $this->actingAs($adminB, 'sanctum')
            ->getJson('/api/v1/admin/dashboard/stats')
            ->assertStatus(200);
    }
}
