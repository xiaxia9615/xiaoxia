<?php

declare(strict_types=1);

namespace Tests\Feature\Order;

use App\Modules\Order\Models\Order;
use App\Modules\Product\Models\Product;
use App\Modules\User\Models\User;
use Database\Factories\UserFactory;
use Database\Factories\ProductFactory;
use App\Modules\Order\Enums\OrderStatus;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SkillOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_技能订单全流程流转(): void
    {
        $buyer = UserFactory::new()->create();
        // 初始化平台账户余额，确保分账时账本不报错
        app(\App\Modules\Wallet\Contracts\WalletContract::class)->record('order_commission', 999, [
            ['owner_type' => 'platform', 'owner_id' => 0, 'account_type' => 'platform', 'direction' => 'credit', 'amount' => 1000],
        ]);
        $provider = UserFactory::new()->create();
        $product = ProductFactory::new()->create(['type' => 1, 'user_id' => $provider->id]);
        $order = Order::create([
            'order_no' => 'TEST' . time(),
            'user_id' => $buyer->id,
            'product_id' => $product->id,
            'amount' => 100,
            'product_name' => '测试技能服务快照',
            'status' => OrderStatus::Paid,
        ]);

        // 1. 开发者接单
        $this->actingAs($provider, 'sanctum')->postJson("/api/v1/orders/{$order->id}/accept")->assertOk();
        $this->assertEquals(OrderStatus::Accepted, $order->fresh()->status);

        // 2. 开发者交付
        $this->actingAs($provider, 'sanctum')->postJson("/api/v1/orders/{$order->id}/deliver")->assertOk();
        $this->assertEquals(OrderStatus::Delivered, $order->fresh()->status);

        // 3. 买家验收
        $this->actingAs($buyer, 'sanctum')->postJson("/api/v1/orders/{$order->id}/confirm")->assertOk();
        $this->assertEquals(OrderStatus::Completed, $order->fresh()->status);
    }
}
