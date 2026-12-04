<?php

declare(strict_types=1);

namespace App\Modules\Order\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case PendingShipment = 'pending_shipment';
    case Accepted = 'accepted';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';
    case Completed = 'completed';
    case Refunded = 'refunded';

    /**
     * 是否可支付：仅待支付订单可支付
     */
    public function canPay(): bool
    {
        return $this === self::Pending;
    }

    /**
     * 是否可取消：仅待支付订单可取消
     */
    public function canCancel(): bool
    {
        return $this === self::Pending;
    }

    /**
     * 是否可退款：已支付或待发货订单可退款（已交付/已完成的虚拟订单不可退款）
     */
    public function canRefund(): bool
    {
        return $this === self::Paid || $this === self::PendingShipment;
    }

    /**
     * 是否可发货：已支付或待发货的实物订单可发货，发货后状态置为已完成。
     * 虚拟订单自动交付，无需人工发货。
     */
    public function canShip(): bool
    {
        return $this === self::Paid || $this === self::PendingShipment;
    }

    /**
     * 是否可接单：仅已支付的人工技能订单可接单
     */
    public function canAccept(): bool
    {
        return $this === self::Paid;
    }

    /**
     * 是否可交付：仅已接单的技能订单可交付
     */
    public function canDeliver(): bool
    {
        return $this === self::Accepted;
    }

    /**
     * 是否可验收：仅已交付的技能订单可验收
     */
    public function canConfirm(): bool
    {
        return $this === self::Delivered;
    }

    /**
     * 中文标签
     */
    public function label(): string
    {
        return match ($this) {
            self::Pending => '待支付',
            self::Paid => '已支付',
            self::PendingShipment => '待发货',
            self::Accepted => '已接单',
            self::Delivered => '待验收',
            self::Cancelled => '已取消',
            self::Completed => '已完成',
            self::Refunded => '已退款',
        };
    }
}
