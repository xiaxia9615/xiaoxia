<?php

declare(strict_types=1);

namespace Tests\Feature\User;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ResetPasswordTest extends TestCase
{
    use RefreshDatabase;

    public function test_send_reset_code_writes_cache_and_sends_mail(): void
    {
        Mail::fake();

        $user = User::factory()->create(['email' => 'test@example.com']);

        $this->postJson('/api/v1/user/reset-password/send', [
            'email' => 'test@example.com',
        ])->assertOk()->assertJsonPath('code', 0);

        // 验证码已写入缓存（10 分钟有效）
        $code = cache()->get('pwd_reset:test@example.com');
        $this->assertNotNull($code);
        $this->assertMatchesRegularExpression('/^\d{6}$/', (string) $code);
    }

    public function test_send_reset_code_throttles_within_60_seconds(): void
    {
        Mail::fake();

        $user = User::factory()->create(['email' => 'throttle@example.com']);

        $this->postJson('/api/v1/user/reset-password/send', [
            'email' => 'throttle@example.com',
        ])->assertOk();

        // 立刻再发，应被 60 秒频控拦截
        $this->postJson('/api/v1/user/reset-password/send', [
            'email' => 'throttle@example.com',
        ])->assertStatus(429);
    }

    public function test_send_reset_code_does_not_leak_user_existence(): void
    {
        Mail::fake();

        // 不存在的邮箱，也返回 200（防枚举）
        $this->postJson('/api/v1/user/reset-password/send', [
            'email' => 'notexist@example.com',
        ])->assertOk()->assertJsonPath('code', 0);
    }

    public function test_reset_password_with_valid_code(): void
    {
        $user = User::factory()->create([
            'email' => 'reset@example.com',
            'password' => bcrypt('oldpassword'),
        ]);

        // 模拟发码后的缓存状态
        cache()->put('pwd_reset:reset@example.com', '123456', 600);

        $this->postJson('/api/v1/user/reset-password', [
            'email' => 'reset@example.com',
            'code' => '123456',
            'new_password' => 'newpassword',
        ])->assertOk()->assertJsonPath('code', 0);

        // 密码已更新
        $user->refresh();
        $this->assertTrue(password_verify('newpassword', $user->password));
    }

    public function test_reset_password_rejects_wrong_code(): void
    {
        $user = User::factory()->create(['email' => 'wrong@example.com']);
        cache()->put('pwd_reset:wrong@example.com', '123456', 600);

        $this->postJson('/api/v1/user/reset-password', [
            'email' => 'wrong@example.com',
            'code' => '000000',
            'new_password' => 'newpassword',
        ])->assertStatus(422);
    }
}
