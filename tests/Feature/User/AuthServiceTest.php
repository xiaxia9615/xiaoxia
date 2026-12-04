<?php

declare(strict_types=1);

namespace Tests\Feature\User;

use App\Models\User;
use App\Modules\User\Contracts\Events\UserRegistered;
use App\Modules\User\Services\AuthService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use Tests\TestCase;

/**
 * AuthService 单元级测试。
 *
 * LoginTest 已覆盖 API 层的登录响应结构，这里聚焦 Service 自身契约：
 * 注册创建用户 + 派发 UserRegistered 事件 + 返回 token；
 * 登录的凭证校验与账户状态拦截。
 */
final class AuthServiceTest extends TestCase
{
    use RefreshDatabase;

    private function service(): AuthService
    {
        return app(AuthService::class);
    }

    public function test_register_creates_user_and_returns_token(): void
    {
        $result = $this->service()->register('new-user', 'new@test.com', 'secret123');

        $this->assertArrayHasKey('user', $result);
        $this->assertArrayHasKey('token', $result);
        $this->assertNotEmpty($result['token']);
        $this->assertSame('new-user', $result['user']['name']);
        $this->assertSame('new@test.com', $result['user']['email']);

        $user = User::query()->where('email', 'new@test.com')->first();
        $this->assertNotNull($user);
        $this->assertSame(1, (int) $user->status);
        $this->assertTrue(Hash::check('secret123', $user->password));
    }

    public function test_register_dispatches_user_registered_event(): void
    {
        Event::fake([UserRegistered::class]);

        $this->service()->register('event-user', 'event@test.com', 'secret123');

        Event::assertDispatched(UserRegistered::class);
    }

    public function test_login_succeeds_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'email' => 'login-ok@test.com',
            'password' => Hash::make('secret123'),
            'is_active' => true,
        ]);
        $user->status = 1;
        $user->save();

        $result = $this->service()->login('login-ok@test.com', 'secret123');

        $this->assertArrayHasKey('token', $result);
        $this->assertNotEmpty($result['token']);
        $this->assertSame($user->id, $result['user']['id']);
    }

    public function test_login_throws_on_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'wrong-pw@test.com',
            'password' => Hash::make('secret123'),
            'is_active' => true,
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('invalid credentials');

        $this->service()->login('wrong-pw@test.com', 'bad-password');
    }

    public function test_login_throws_on_unknown_email(): void
    {
        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('invalid credentials');

        $this->service()->login('nobody@test.com', 'whatever');
    }

    public function test_login_throws_when_account_disabled(): void
    {
        $user = User::factory()->create([
            'email' => 'disabled@test.com',
            'password' => Hash::make('secret123'),
            'is_active' => false,
        ]);
        $user->status = 1;
        $user->save();

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('account disabled');

        $this->service()->login('disabled@test.com', 'secret123');
    }

    public function test_login_throws_when_status_not_active(): void
    {
        $user = User::factory()->create([
            'email' => 'inactive-status@test.com',
            'password' => Hash::make('secret123'),
            'is_active' => true,
        ]);
        $user->status = 0;
        $user->save();

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('account disabled');

        $this->service()->login('inactive-status@test.com', 'secret123');
    }
}
