<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Models\PaymentOrder;
use App\Models\User;
use App\Modules\Payment\Services\PaymentGatewayFactory;
use App\Modules\Wallet\Services\WalletService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;
use RuntimeException;

final class PaymentNotifyController
{
    public function wechat(Request $request): JsonResponse
    {
        return $this->handleNotify('wechat', $request, 'SUCCESS');
    }

    public function alipay(Request $request): JsonResponse
    {
        return $this->handleNotify('alipay', $request, 'success');
    }

    public function mock(Request $request): JsonResponse
    {
        return $this->handleNotify('mock', $request, 'SUCCESS');
    }

    /**
     * 统一处理支付回调。
     *
     * 网关必须按 URL 通道选择，不能复用 config('payment.default')：
     * 默认网关为 alipay 时微信回调会走支付宝验签而必然失败，用户付款后不到账；
     * 默认网关为 mock 时微信通道更会免验签直接入账。
     *
     * 原始报文与请求头一并透传：微信 V3 签名基于「原始报文 + Wechatpay-* 头」，
     * 仅传解析后的数组会导致验签 100% 失败。
     */
    private function handleNotify(string $channel, Request $request, string $successResponse): JsonResponse
    {
        if (config('app.env') === 'production'
            && $channel === 'mock'
            && ! config('payment.allow_mock')) {
            Log::error('payment notify rejected: mock gateway in production', ['channel' => $channel]);

            return response()->json(['code' => 'FAIL'], 200);
        }

        try {
            $gateway = app(PaymentGatewayFactory::class)->makeFor($channel);
        } catch (RuntimeException|InvalidArgumentException $e) {
            Log::error('payment notify rejected: gateway unavailable', [
                'channel' => $channel,
                'error' => $e->getMessage(),
            ]);

            return response()->json(['code' => 'FAIL'], 200);
        }

        // 空报文按「未提供」处理，让微信网关走明确的缺参分支而非拿空串去验签
        $rawBody = $request->getContent();
        $result = $gateway->verifyNotify(
            $request->all(),
            $request->headers->all(),
            $rawBody === '' ? null : $rawBody,
        );

        if (! $result['verified']) {
            return response()->json(['code' => 'FAIL'], 200);
        }

        $orderNo = $result['order_no'];

        try {
            DB::transaction(function () use ($orderNo, $result) {
                $order = PaymentOrder::query()
                    ->where('order_no', $orderNo)
                    ->lockForUpdate()
                    ->first();

                if ($order === null) {
                    throw new RuntimeException('回调订单不存在: '.$orderNo);
                }

                if ($order->status === 'paid') {
                    return; // 幂等，已处理
                }

                $amount = (int) $result['amount_in_cents'];
                if ($amount !== (int) $order->amount_in_cents) {
                    Log::warning('payment amount mismatch', [
                        'order_no' => $orderNo,
                        'expected' => $order->amount_in_cents,
                        'actual' => $amount,
                    ]);
                    throw new RuntimeException('回调金额与订单金额不一致');
                }

                $order->status = 'paid';
                $order->paid_at = now();
                $order->save();

                $user = User::query()->findOrFail($order->user_id);
                $walletService = app(WalletService::class);
                $walletService->deposit($user, $amount, $orderNo);
            });
        } catch (RuntimeException $e) {
            Log::warning('payment notify failed', [
                'order_no' => $orderNo,
                'error' => $e->getMessage(),
            ]);

            return response()->json(['code' => 'FAIL'], 200);
        }

        return response()->json(['code' => $successResponse], 200);
    }
}
