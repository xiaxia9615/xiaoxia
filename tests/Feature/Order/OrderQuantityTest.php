<?php

declare(strict_types=1);

namespace Tests\Feature\Order;

use App\Models\User;
use App\Modules\Order\Services\OrderService;
use App\Modules\Product\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

class OrderQuantityTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_order_with_quantity_multiplies_amount(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create(['price' => 1000, 'status' => 1]);

        $order = app(OrderService::class)->createOrder($user->id, $product->id, 3);

        $this->assertSame(3, $order->quantity);
        $this->assertSame(3000, (int) $order->amount);
        $this->assertSame(3, $order->product_snapshot['quantity']);
    }

    public function test_create_order_rejects_zero_quantity(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create(['price' => 1000, 'status' => 1]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('购买数量无效');

        app(OrderService::class)->createOrder($user->id, $product->id, 0);
    }

    public function test_create_order_rejects_quantity_over_99(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create(['price' => 1000, 'status' => 1]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('购买数量无效');

        app(OrderService::class)->createOrder($user->id, $product->id, 100);
    }

    public function test_create_order_default_quantity_is_one(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create(['price' => 1000, 'status' => 1]);

        $order = app(OrderService::class)->createOrder($user->id, $product->id);

        $this->assertSame(1, $order->quantity);
        $this->assertSame(1000, (int) $order->amount);
    }
}
