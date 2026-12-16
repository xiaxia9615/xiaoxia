<?php

declare(strict_types=1);

namespace Tests\Feature\ApiKey;

use App\Models\User;
use App\Modules\ApiKey\Models\ApiKey;
use App\Modules\ApiKey\Services\ApiKeyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiKeyServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_generate_returns_plain_key_with_sk_prefix(): void
    {
        $user = User::factory()->create();

        $result = app(ApiKeyService::class)->generate($user, 'test-key');

        $this->assertStringStartsWith('sk_', $result['key']);
        $this->assertSame('test-key', $result['name']);
        $this->assertIsInt($result['id']);
        // sk_ + 32 位随机
        $this->assertSame(3 + 32, strlen($result['key']));
    }

    public function test_generate_stores_hash_not_plaintext(): void
    {
        $user = User::factory()->create();
        $result = app(ApiKeyService::class)->generate($user);

        $stored = ApiKey::find($result['id']);
        $this->assertNotNull($stored);
        $this->assertSame(hash('sha256', $result['key']), $stored->key_hash);
        // 明文和 hash 不相等（说明是哈希）
        $this->assertNotSame($result['key'], $stored->key_hash);
    }

    public function test_generate_stores_prefix_as_first_11_chars(): void
    {
        $user = User::factory()->create();
        $result = app(ApiKeyService::class)->generate($user);

        $stored = ApiKey::find($result['id']);
        $this->assertSame(substr($result['key'], 0, 11), $stored->key_prefix);
    }

    public function test_list_by_user_returns_only_own_keys(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();
        $service = app(ApiKeyService::class);

        $service->generate($userA, 'a-key');
        $service->generate($userB, 'b-key');

        $list = $service->listByUser($userA);

        $this->assertCount(1, $list);
        $this->assertSame('a-key', $list[0]['name']);
    }

    public function test_list_by_user_does_not_expose_key_hash(): void
    {
        $user = User::factory()->create();
        app(ApiKeyService::class)->generate($user);

        $list = app(ApiKeyService::class)->listByUser($user);

        $this->assertArrayNotHasKey('key_hash', $list[0]);
        $this->assertArrayHasKey('key_prefix', $list[0]);
    }

    public function test_list_by_user_ordered_desc_by_id(): void
    {
        $user = User::factory()->create();
        $service = app(ApiKeyService::class);

        $service->generate($user, 'first');
        $service->generate($user, 'second');
        $service->generate($user, 'third');

        $list = $service->listByUser($user);

        $this->assertSame('third', $list[0]['name']);
        $this->assertSame('second', $list[1]['name']);
        $this->assertSame('first', $list[2]['name']);
    }

    public function test_revoke_own_key_succeeds(): void
    {
        $user = User::factory()->create();
        $service = app(ApiKeyService::class);
        $result = $service->generate($user);

        $ok = $service->revoke($user, $result['id']);

        $this->assertTrue($ok);
        $this->assertSame(0, ApiKey::find($result['id'])->status);
    }

    public function test_revoke_others_key_fails(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $service = app(ApiKeyService::class);
        $result = $service->generate($owner);

        $ok = $service->revoke($other, $result['id']);

        $this->assertFalse($ok);
        // 原 key 未被撤销
        $this->assertSame(1, ApiKey::find($result['id'])->status);
    }
}
