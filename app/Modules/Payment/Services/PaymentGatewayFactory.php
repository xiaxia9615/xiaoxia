<?php

declare(strict_types=1);

namespace App\Modules\Payment\Services;

use App\Modules\Payment\Contracts\PaymentGatewayInterface;
use InvalidArgumentException;
use RuntimeException;

final class PaymentGatewayFactory
{
    public function make(): PaymentGatewayInterface
    {
        return $this->makeFor((string) config('payment.default'));
    }

    /**
     * 按指定通道创建网关实例。
     *
     * 支付回调必须按 URL 通道（wechat / alipay）选择网关，不能复用全局默认值：
     * 默认网关是 alipay 时，微信回调会走支付宝验签而必然失败，用户付了钱却不到账；
     * 默认网关是 mock 时，微信通道更会免验签直接入账。
     */
    public function makeFor(string $gateway): PaymentGatewayInterface
    {
        // 按通道覆盖具体实现：测试或灰度场景可绑定 payment.gateway.{channel} 注入替身，
        // 而不必替换全局 PaymentGatewayInterface（那样会连带影响充值、下单等其它入口）。
        $override = 'payment.gateway.'.$gateway;
        if (app()->bound($override)) {
            $instance = app($override);
            if ($instance instanceof PaymentGatewayInterface) {
                return $instance;
            }
        }

        if ($gateway === 'mock' && ! config('payment.allow_mock')) {
            throw new RuntimeException(
                'Mock payment gateway is disabled (ALLOW_MOCK_PAYMENT=false). '
                .'Set PAYMENT_GATEWAY to a real gateway in production.'
            );
        }

        return match ($gateway) {
            'mock' => new MockPaymentGateway,
            'wechat' => new WechatPayGateway,
            'alipay' => new AlipayGateway,
            default => throw new InvalidArgumentException('Unknown payment gateway: '.$gateway),
        };
    }
}
