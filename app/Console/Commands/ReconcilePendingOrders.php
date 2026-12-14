<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Modules\Order\Enums\OrderStatus;
use App\Modules\Order\Models\Order;
use App\Modules\Order\Services\OrderService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

final class ReconcilePendingOrders extends Command
{
    protected $signature = 'orders:reconcile {--minutes=5}';

    protected $description = '对账超时未支付订单：主动查单兜底，防止回调丢失导致订单永远 pending';

    public function handle(): int
    {
        // PHP 8.6 特性：clamp()
        // 强制将分钟数限制在 1 到 60 之间，防止恶意或错误参数导致全表扫描
        $minutes = clamp((int) $this->option('minutes'), 1, 60);

        $orders = Order::query()
            ->where('status', OrderStatus::Pending)
            ->where('created_at', '<=', now()->subMinutes($minutes))
            ->limit(100)
            ->get();

        foreach ($orders as $order) {
            try {
                app(OrderService::class)->syncOrderStatus($order->id, $order->user_id);
            } catch (Throwable $e) {
                Log::warning('orders:reconcile failed', [
                    'order_no' => $order->order_no,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return Command::SUCCESS;
    }
}
