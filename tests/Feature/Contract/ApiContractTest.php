<?php

declare(strict_types=1);

namespace Tests\Feature\Contract;

use App\Models\User;
use App\Modules\Comment\Models\Comment;
use App\Modules\Order\Models\Order;
use App\Modules\Product\Models\Product;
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

    public function test_admin订单列表筛选_keyword过滤且data_list结构正确(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'is_active' => true]);
        $user = User::factory()->create(['name' => '测试买家']);
        $product = Product::factory()->create(['type' => 2, 'status' => 1, 'nature' => 'physical']);

        Order::factory()->create([
            'order_no' => 'FILTER001',
            'user_id' => $user->id,
            'product_id' => $product->id,
            'amount' => 5600,
            'status' => 'pending',
        ]);
        Order::factory()->create([
            'order_no' => 'OTHER002',
            'user_id' => $user->id,
            'product_id' => $product->id,
            'amount' => 9900,
            'status' => 'paid',
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/orders?keyword=FILTER');

        $response->assertOk()
            ->assertJsonPath('code', 0)
            ->assertJsonPath('data.list', fn ($v) => is_array($v))
            ->assertJsonPath('data.total', fn ($v) => is_int($v));

        $list = $response->json('data.list');
        $this->assertCount(1, $list);
        $this->assertSame('FILTER001', $list[0]['order_no']);

        foreach (['id', 'order_no', 'amount', 'status', 'nature', 'tracking_no', 'product_name', 'user_name', 'user_email', 'created_at'] as $key) {
            $this->assertArrayHasKey($key, $list[0]);
        }
    }

    public function test_admin查看技能服务单_返回状态与状态标签(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'is_active' => true]);
        $user = User::factory()->create(['name' => '技能买家']);
        $product = Product::factory()->create(['type' => 1, 'status' => 1, 'nature' => 'virtual']);

        $accepted = Order::factory()->create([
            'order_no' => 'SKILLACCEPTED001',
            'user_id' => $user->id,
            'product_id' => $product->id,
            'amount' => 10000,
            'status' => 'accepted',
        ]);
        $delivered = Order::factory()->create([
            'order_no' => 'SKILLDELIVERED002',
            'user_id' => $user->id,
            'product_id' => $product->id,
            'amount' => 20000,
            'status' => 'delivered',
        ]);

        $listResponse = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/orders?keyword=SKILLACCEPTED');

        $listResponse->assertOk()
            ->assertJsonPath('code', 0)
            ->assertJsonPath('data.list.0.status', 'accepted')
            ->assertJsonPath('data.list.0.status_label', '已接单');

        $listItem = $listResponse->json('data.list.0');
        $this->assertIsArray($listItem);
        $this->assertArrayHasKey('status', $listItem);
        $this->assertArrayHasKey('status_label', $listItem);
        $this->assertSame(1, $listItem['product_type']);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/orders/'.$accepted->id)
            ->assertOk()
            ->assertJsonPath('data.status', 'accepted')
            ->assertJsonPath('data.status_label', '已接单');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/orders/'.$delivered->id)
            ->assertOk()
            ->assertJsonPath('data.status', 'delivered')
            ->assertJsonPath('data.status_label', '待验收');
    }

    public function test_admin订单导出_cs_v_含表头和数据行(): void
    {
        $admin = User::factory()->create(['is_admin' => true, 'is_active' => true]);
        $user = User::factory()->create(['name' => '导出用户', 'email' => 'export@test.com']);
        $product = Product::factory()->create(['type' => 2, 'status' => 1, 'nature' => 'physical']);

        Order::factory()->create([
            'order_no' => 'EXPORT001',
            'user_id' => $user->id,
            'product_id' => $product->id,
            'amount' => 7800,
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->get('/api/v1/admin/orders/export');

        $response->assertOk();
        $this->assertStringContainsString('text/csv', $response->headers->get('Content-Type'));

        $content = $response->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
        $this->assertStringContainsString('order_no,amount,status,nature,tracking_no,product_name,user_name,user_email,created_at', $content);
        $this->assertStringContainsString('EXPORT001', $content);
        $this->assertStringContainsString('export@test.com', $content);
    }
}
