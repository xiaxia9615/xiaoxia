<?php

declare(strict_types=1);

namespace App\Modules\Order\Models;

use App\Modules\Order\Enums\OrderStatus;
use App\Modules\Product\Models\Product;
use App\Modules\User\Models\User;
use Database\Factories\OrderFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $amount
 * @property string $product_name
 * @property array|null $product_snapshot
 * @property Carbon|null $paid_at
 * @property string|null $tracking_no
 * @property string|null $express_company
 * @property Carbon|null $shipped_at
 * @property string $order_no
 * @property int $user_id
 * @property int $product_id
 * @property OrderStatus $status
 * @property Carbon|null $created_at
 */
class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_no',
        'user_id',
        'product_id',
        'amount',
        'quantity',
        'product_name',
        'product_snapshot',
        'status',
        'paid_at',
        'tracking_no',
        'express_company',
        'shipped_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'quantity' => 'integer',
            'product_snapshot' => 'array',
            'status' => OrderStatus::class,
            'paid_at' => 'datetime',
            'shipped_at' => 'datetime',
        ];
    }

    protected static function newFactory()
    {
        return OrderFactory::new();
    }

    /**
     * 买家
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * 商品（基于快照，历史订单不受商品后续修改影响）
     *
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }
}
