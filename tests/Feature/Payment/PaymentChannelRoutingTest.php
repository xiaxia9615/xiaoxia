<?php

declare(strict_types=1);

namespace Tests\Feature\Payment;

use App\Models\PaymentOrder;
use App\Models\User;
use App\Modules\Payment\Contracts\PaymentGatewayInterface;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 支付回调通道选路测试。
 *
 * 背景：历史上 PaymentNotifyController 用 app(PaymentGatewayInterface::class) 取网关，
 * 而该绑定只按 config('payment.default') 决定实现，与回调 URL 通道无关。
 * 默认网关为 alipay 时微信回调会走支付宝验签而必然失败（用户付钱不到账）；
 * 默认网关为 mock 时微信通道更会免验签直接入账。
 * 本测试锁定「通道 -> 网关」的映射，防止回归。
 */
class PaymentChannelRoutingTest extends TestCase
{
    use RefreshDatabase;

    /**
     * 构造一个只记录被调用通道的网关替身。
     */
    private function bindFakeGateway(string $channel, array &$calls): void
    {
        $this->app->bind('payment.gateway.'.$channel, function () use ($channel, &$calls) {
            return new class($channel, $calls) implements PaymentGatewayInterface
            {
                /** @param array<int, string> $calls */
                public function __construct(
                    private readonly string $channel,
                    private array &$calls,
                ) {}

                public function transfer(string $account, int $amountInCents): bool
                {
                    return false;
                }

                public function createPayment(string $orderNo, int $amountInCents, string $subject): array
                {
                    return [];
                }

                public function verifyNotify(array $payload, array $headers = [], ?string $rawBody = null): array
                {
                    $this->calls[] = $this->channel;

                    return ['verified' => false, 'order_no' => '', 'amount_in_cents' => 0];
                }

                public function queryPayment(string $outTradeNo): array
                {
                    return ['paid' => false, 'trade_status' => '', 'raw' => []];
                }
            };
        });
    }

    public function test_wechat_notify_uses_wechat_gateway(): void
    {
        $calls = [];
        $this->bindFakeGateway('wechat', $calls);
        $this->bindFakeGateway('alipay', $calls);

        $this->postJson('/api/v1/payment/notify/wechat', [])->assertOk();

        $this->assertSame(['wechat'], $calls, '微信回调必须走微信网关，不得落到默认网关');
    }

    public function test_alipay_notify_uses_alipay_gateway(): void
    {
        $calls = [];
        $this->bindFakeGateway('wechat', $calls);
        $this->bindFakeGateway('alipay', $calls);

        $this->postJson('/api/v1/payment/notify/alipay', [])->assertOk();

        $this->assertSame(['alipay'], $calls, '支付宝回调必须走支付宝网关，不得落到默认网关');
    }

    public function test_each_channel_does_not_leak_to_other(): void
    {
        $calls = [];
        $this->bindFakeGateway('wechat', $calls);
        $this->bindFakeGateway('alipay', $calls);

        $this->postJson('/api/v1/payment/notify/wechat', [])->assertOk();
        $this->postJson('/api/v1/payment/notify/alipay', [])->assertOk();

        $this->assertSame(['wechat', 'alipay'], $calls);
    }

    public function test_wechat_notify_without_signature_headers_is_rejected(): void
    {
        // 真实微信网关在缺少原始报文/签名头时必须判验签失败，绝不能放行入账
        $user = User::factory()->create();
        $order = PaymentOrder::create([
            'user_id' => $user->id,
            'order_no' => 'PAY_CHANNEL_001',
            'amount_in_cents' => 5000,
            'gateway' => 'wechat',
            'status' => 'pending',
        ]);

        config([
            'payment.default' => 'wechat',
            'payment.wechat.app_id' => 'wx-test-app',
            'payment.wechat.mch_id' => 'mch-test',
            'payment.wechat.mch_secret_cert' => '/tmp/fake_cert.pem',
            'payment.wechat.mch_secret_key' => str_repeat('k', 32),
        ]);

        $response = $this->postJson('/api/v1/payment/notify/wechat', [
            'out_trade_no' => 'PAY_CHANNEL_001',
            'amount' => ['total' => 500],
        ]);

        $response->assertOk()->assertJson(['code' => 'FAIL']);
        $this->assertSame('pending', $order->fresh()->status, '验签失败不得改变订单状态');
    }
}
