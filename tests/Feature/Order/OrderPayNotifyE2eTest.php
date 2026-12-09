<?php

declare(strict_types=1);

namespace Tests\Feature\Order;

use App\Models\User;
use App\Modules\Ledger\Contracts\LedgerContract;
use App\Modules\Order\Enums\OrderStatus;
use App\Modules\Order\Models\Order;
use App\Modules\Order\Services\OrderService;
use App\Modules\Product\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * 购物订单支付回调 E2E 链路（MockPaymentGateway）：
 * 下单 → 支付 → 异步回调 → 订单变 Paid 并完成分账。
 */
class OrderPayNotifyE2eTest extends TestCase
{
    use RefreshDatabase;

    private function makePhysicalProduct(User $seller): Product
    {
        return Product::factory()->create([
            'user_id' => $seller->id,
            'price' => 10000,
            'status' => 1,
            'type' => 2,
            'nature' => Product::NATURE_PHYSICAL,
        ]);
    }

    /** 完整链路：下单 → 支付 → 回调 → 订单变 Paid，开发者分账 80% */
    public function test_full_chain_create_pay_notify_then_order_paid(): void
    {
        Http::fake();

        $buyer = User::factory()->create();
        $seller = User::factory()->create(['is_developer' => true]);
        $product = $this->makePhysicalProduct($seller);

        // 1. 下单：生成待支付订单
        $orderService = app(OrderService::class);
        $order = $orderService->createOrder($buyer->id, $product->id);
        $this->assertSame(OrderStatus::Pending, $order->status);

        // 2. 支付：MockPaymentGateway 返回支付信息，订单状态不变
        $result = $orderService->payOrder($order->id, $buyer->id);
        $this->assertArrayHasKey('pay_url', $result);
        $this->assertSame(OrderStatus::Pending, $order->refresh()->status);

        // 3. 异步回调：mock 网关验签通过，订单确认支付
        $this->postJson('/api/v1/payment/notify/mock', [
            'order_no' => $order->order_no,
            'amount_in_cents' => (int) $order->amount,
        ])
            ->assertOk()
            ->assertJsonPath('code', 'SUCCESS');

        // 4. 订单变 Paid
        $paid = Order::query()->where('order_no', $order->order_no)->firstOrFail();
        $this->assertSame(OrderStatus::Paid, $paid->status);
        $this->assertNotNull($paid->paid_at);

        // 5. 分账完成：开发者 80%（100000 毫 × 80% = 80000）
        $ledger = app(LedgerContract::class);
        $this->assertSame(80000, (int) $ledger->balance('user', $seller->id, 'balance'));
    }

    /** 重复回调幂等：订单保持 Paid，不重复分账 */
    public function test_duplicate_notify_is_idempotent(): void
    {
        Http::fake();

        $buyer = User::factory()->create();
        $seller = User::factory()->create(['is_developer' => true]);
        $product = $this->makePhysicalProduct($seller);

        $orderService = app(OrderService::class);
        $order = $orderService->createOrder($buyer->id, $product->id);
        $orderService->payOrder($order->id, $buyer->id);

        $payload = [
            'order_no' => $order->order_no,
            'amount_in_cents' => (int) $order->amount,
        ];

        $this->postJson('/api/v1/payment/notify/mock', $payload)
            ->assertOk()
            ->assertJsonPath('code', 'SUCCESS');
        $this->postJson('/api/v1/payment/notify/mock', $payload)
            ->assertOk()
            ->assertJsonPath('code', 'SUCCESS');

        $paid = Order::query()->where('order_no', $order->order_no)->firstOrFail();
        $this->assertSame(OrderStatus::Paid, $paid->status);

        $ledger = app(LedgerContract::class);
        $this->assertSame(80000, (int) $ledger->balance('user', $seller->id, 'balance'));
    }

    /** 金额不一致：返回 FAIL，订单保持 Pending */
    public function test_notify_with_mismatched_amount_returns_fail(): void
    {
        Http::fake();

        $buyer = User::factory()->create();
        $seller = User::factory()->create(['is_developer' => true]);
        $product = $this->makePhysicalProduct($seller);

        $orderService = app(OrderService::class);
        $order = $orderService->createOrder($buyer->id, $product->id);
        $orderService->payOrder($order->id, $buyer->id);

        $this->postJson('/api/v1/payment/notify/mock', [
            'order_no' => $order->order_no,
            'amount_in_cents' => (int) $order->amount - 1,
        ])
            ->assertOk()
            ->assertJsonPath('code', 'FAIL');

        $pending = Order::query()->where('order_no', $order->order_no)->firstOrFail();
        $this->assertSame(OrderStatus::Pending, $pending->status);
        $this->assertNull($pending->paid_at);
    }

    /** 订单不存在：返回 FAIL */
    public function test_notify_with_unknown_order_returns_fail(): void
    {
        Http::fake();

        $this->postJson('/api/v1/payment/notify/mock', [
            'order_no' => '20991231999999',
            'amount_in_cents' => 100000,
        ])
            ->assertOk()
            ->assertJsonPath('code', 'FAIL');
    }

    /** 对账命令：超时 pending 订单主动查单兜底（mock 网关未支付，保持 Pending），命令正常退出 */
    public function test_reconcile_command_runs_on_stale_pending_orders(): void
    {
        Http::fake();

        $buyer = User::factory()->create();
        $seller = User::factory()->create(['is_developer' => true]);
        $product = $this->makePhysicalProduct($seller);

        $order = Order::factory()->create([
            'user_id' => $buyer->id,
            'product_id' => $product->id,
            'amount' => 100000,
            'status' => OrderStatus::Pending->value,
            'created_at' => now()->subMinutes(10),
        ]);

        $this->artisan('orders:reconcile --minutes=5')->assertExitCode(0);

        // mock 网关查单返回未支付，订单保持 Pending
        $this->assertSame(OrderStatus::Pending, $order->refresh()->status);
    }
}
