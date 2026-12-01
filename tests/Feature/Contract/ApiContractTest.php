<?php

declare(strict_types=1);

namespace Tests\Feature\Contract;

use App\Modules\Comment\Models\Comment;
use App\Modules\Product\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiContractTest extends TestCase
{
    use RefreshDatabase;

    public function test_评论列表契约_data_list_为数组(): void
    {
        $user = User::factory()->create(['name' => '契约用户']);
        $product = Product::factory()->create(['type' => 2, 'status' => 1]);
        Comment::create([
            'user_id' => $user->id,
            'product_id' => $product->id,
            'content' => '契约测试评论',
        ]);

        $response = $this->getJson("/api/v1/comments/index?product_id={$product->id}");

        $response->assertOk()
            ->assertJsonPath('code', 0)
            ->assertJsonPath('data.list', fn ($v) => is_array($v))
            ->assertJsonPath('data.total', fn ($v) => is_int($v));

        $item = $response->json('data.list.0');
        $this->assertIsArray($item);
        foreach (['id', 'product_id', 'content', 'user_name', 'created_at'] as $key) {
            $this->assertArrayHasKey($key, $item);
        }
    }

    public function test_商品列表契约_data_data_为数组_cover_允许_null(): void
    {
        Product::factory()->create(['type' => 2, 'status' => 1, 'cover' => null]);
        Product::factory()->create(['type' => 2, 'status' => 1, 'cover' => 'https://example.com/a.png']);

        $response = $this->getJson('/api/v1/products');

        $response->assertOk()
            ->assertJsonPath('data.data', fn ($v) => is_array($v))
            ->assertJsonPath('data.total', fn ($v) => is_int($v));

        $covers = collect($response->json('data.data'))->pluck('cover');
        $this->assertTrue($covers->contains(null));
        $this->assertTrue($covers->every(fn ($c) => is_string($c) || is_null($c)));
    }

    public function test_商品详情契约_不存在返回_404(): void
    {
        $product = Product::factory()->create(['type' => 2, 'status' => 1]);

        $this->getJson("/api/v1/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $product->id)
            ->assertJsonStructure(['data' => ['id', 'name', 'cover', 'price']]);

        $this->getJson('/api/v1/products/999999')->assertNotFound();
    }
}
