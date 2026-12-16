<?php

declare(strict_types=1);

namespace Tests\Feature\Aftersale;

use App\Models\User;
use App\Modules\Aftersale\Models\Aftersale;
use App\Modules\Aftersale\Services\AftersaleService;
use App\Modules\Order\Enums\OrderStatus;
use App\Modules\Order\Models\Order;
use App\Modules\Product\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

class AftersaleServiceTest extends TestCase
{
    use RefreshDatabase;

    private function makeOrder(int $userId, OrderStatus $status = OrderStatus::Paid, int $amount = 10000): Order
    {
        $product = Product::factory()->create(['price' => $amount, 'status' => 1]);

        return Order::factory()->create([
            'user_id' => $userId,
            'product_id' => $product->id,
            'amount' => $amount,
            'status' => $status,
        ]);
    }

    public function test_create_aftersale_for_paid_order(): void
    {
        $user = User::factory()->create();
        $order = $this->makeOrder($user->id, OrderStatus::Paid, 70000);

        $aftersale = app(AftersaleService::class)->create($user->id, [
            'order_id' => $order->id,
            'type' => 1,
            'reason' => '不想要了',
        ]);

        $this->assertSame($order->id, $aftersale->order_id);
        $this->assertSame($user->id, $aftersale->user_id);
        $this->assertSame('pending', $aftersale->status);
        $this->assertSame(70000, $aftersale->refund_amount);
        $this->assertSame($order->order_no, $aftersale->order_no);
    }

    public function test_create_aftersale_for_completed_order(): void
    {
        $user = User::factory()->create();
        $order = $this->makeOrder($user->id, OrderStatus::Completed);

        $aftersale = app(AftersaleService::class)->create($user->id, [
            'order_id' => $order->id,
            'type' => 2,
            'reason' => '质量问题',
        ]);

        $this->assertSame('pending', $aftersale->status);
    }

    public function test_cannot_create_aftersale_for_others_order(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $order = $this->makeOrder($owner->id, OrderStatus::Paid);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('订单不存在或不属于当前用户');

        app(AftersaleService::class)->create($other->id, [
            'order_id' => $order->id,
            'type' => 1,
            'reason' => '不想要了',
        ]);
    }

    public function test_cannot_create_aftersale_for_pending_order(): void
    {
        $user = User::factory()->create();
        $order = $this->makeOrder($user->id, OrderStatus::Pending);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('当前订单状态不支持售后申请');

        app(AftersaleService::class)->create($user->id, [
            'order_id' => $order->id,
            'type' => 1,
            'reason' => '不想要了',
        ]);
    }

    public function test_cannot_create_duplicate_aftersale_with_pending_status(): void
    {
        $user = User::factory()->create();
        $order = $this->makeOrder($user->id, OrderStatus::Paid);

        Aftersale::create([
            'order_id' => $order->id,
            'user_id' => $user->id,
            'order_no' => $order->order_no,
            'type' => 1,
            'status' => 'pending',
            'reason' => '先申请一个',
            'refund_amount' => $order->amount,
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('该订单已有进行中的售后申请');

        app(AftersaleService::class)->create($user->id, [
            'order_id' => $order->id,
            'type' => 1,
            'reason' => '再申请一个',
        ]);
    }

    public function test_cannot_create_duplicate_aftersale_with_approved_status(): void
    {
        $user = User::factory()->create();
        $order = $this->makeOrder($user->id, OrderStatus::Paid);

        Aftersale::create([
            'order_id' => $order->id,
            'user_id' => $user->id,
            'order_no' => $order->order_no,
            'type' => 1,
            'status' => 'approved',
            'reason' => '已通过',
            'refund_amount' => $order->amount,
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('该订单已有进行中的售后申请');

        app(AftersaleService::class)->create($user->id, [
            'order_id' => $order->id,
            'type' => 1,
            'reason' => '重复申请',
        ]);
    }

    public function test_cancel_pending_aftersale(): void
    {
        $user = User::factory()->create();
        $order = $this->makeOrder($user->id, OrderStatus::Paid);

        $aftersale = app(AftersaleService::class)->create($user->id, [
            'order_id' => $order->id,
            'type' => 1,
            'reason' => '不想要了',
        ]);

        $ok = app(AftersaleService::class)->cancel($user->id, $aftersale->id);

        $this->assertTrue($ok);
        $aftersale->refresh();
        $this->assertSame('cancelled', $aftersale->status);
    }

    public function test_cannot_cancel_approved_aftersale(): void
    {
        $user = User::factory()->create();
        $order = $this->makeOrder($user->id, OrderStatus::Paid);

        $aftersale = Aftersale::create([
            'order_id' => $order->id,
            'user_id' => $user->id,
            'order_no' => $order->order_no,
            'type' => 1,
            'status' => 'approved',
            'reason' => '已通过',
            'refund_amount' => $order->amount,
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('仅待处理的申请可取消');

        app(AftersaleService::class)->cancel($user->id, $aftersale->id);
    }

    public function test_cannot_cancel_others_aftersale(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $order = $this->makeOrder($owner->id, OrderStatus::Paid);

        $aftersale = Aftersale::create([
            'order_id' => $order->id,
            'user_id' => $owner->id,
            'order_no' => $order->order_no,
            'type' => 1,
            'status' => 'pending',
            'reason' => '不想要了',
            'refund_amount' => $order->amount,
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('售后申请不存在');

        app(AftersaleService::class)->cancel($other->id, $aftersale->id);
    }
}
