<?php

declare(strict_types=1);

namespace App\Modules\Payment\Services;

use App\Modules\Payment\Contracts\PaymentGatewayInterface;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;
use Yansongda\Pay\Pay;
use Yansongda\Pay\Provider\Wechat;

/**
 * 微信支付网关（V3 API，基于 yansongda/pay v3）。
 *
 * 金额单位约定：内部为分（cents），与微信交互时直接使用分（整数）。
 */
final class WechatPayGateway implements PaymentGatewayInterface
{
    public function transfer(string $account, int $amountInCents): bool
    {
        $result = $this->payClient()->transfer([
            'out_batch_no' => 'transfer_'.time().'_'.random_int(1000, 9999),
            'batch_name' => '提现转账',
            'batch_remark' => '用户提现',
            // 微信转账要「分」，内部是「毫」，故 ÷10
            'total_amount' => intdiv($amountInCents, 10),
            'total_num' => 1,
            'transfer_detail_list' => [
                [
                    'out_detail_no' => 'detail_'.time().'_'.random_int(1000, 9999),
                    'transfer_amount' => intdiv($amountInCents, 10),
                    'transfer_remark' => '提现',
                    'openid' => $account,
                ],
            ],
        ]);

        $batchId = $result->get('batch_id', '');
        if (is_string($batchId) && $batchId !== '') {
            return true;
        }

        Log::warning('WechatPayGateway transfer failed', [
            'account' => $account,
            'amount_in_cents' => $amountInCents,
            'result' => $result->all(),
        ]);

        return false;
    }

    public function createPayment(string $orderNo, int $amountInCents, string $subject): array
    {
        $result = $this->payClient()->scan([
            'out_trade_no' => $orderNo,
            'description' => $subject,
            'amount' => [
                // $amountInCents 实际单位是「毫」，微信要「分」，故 ÷10
                'total' => intdiv($amountInCents, 10),
                'currency' => 'CNY',
            ],
        ]);

        $codeUrl = $result->get('code_url', '');
        if (! is_string($codeUrl) || $codeUrl === '') {
            throw new RuntimeException('Wechat scan response missing code_url');
        }

        return [
            'qr_code' => $codeUrl,
            'out_trade_no' => $orderNo,
        ];
    }

    public function queryPayment(string $outTradeNo): array
    {
        try {
            $result = $this->payClient()->query([
                'out_trade_no' => $outTradeNo,
                'mchid' => config('payment.wechat.mch_id'),
            ]);
        } catch (Throwable $e) {
            Log::warning('WechatPayGateway queryPayment failed', [
                'out_trade_no' => $outTradeNo,
                'error' => $e->getMessage(),
            ]);

            return ['paid' => false, 'trade_status' => '', 'raw' => []];
        }

        $tradeState = (string) $result->get('trade_state', '');
        $paid = in_array($tradeState, ['SUCCESS'], true);

        return [
            'paid' => $paid,
            'trade_status' => $tradeState,
            'raw' => $result->all(),
        ];
    }

    public function verifyNotify(array $payload, array $headers = [], ?string $rawBody = null): array
    {
        // 微信 V3 验签依据是「原始报文 + Wechatpay-* 签名头」，只传解析后的数组时
        // SDK 会因签名为空直接抛 SIGN_EMPTY，导致回调 100% 失败。
        if ($rawBody === null || $headers === []) {
            Log::warning('WechatPayGateway verifyNotify missing raw body or headers', [
                'has_body' => $rawBody !== null,
                'header_count' => count($headers),
            ]);

            return ['verified' => false, 'order_no' => '', 'amount_in_cents' => 0];
        }

        try {
            $collection = $this->payClient()->callback([
                'body' => $rawBody,
                'headers' => $headers,
            ]);
        } catch (Throwable $e) {
            // 区分配置缺失 / 签名非法 / 解密失败，线上回调异常时才有排查线索
            Log::warning('WechatPayGateway verifyNotify failed', [
                'error' => $e->getMessage(),
                'exception' => $e::class,
            ]);

            return ['verified' => false, 'order_no' => '', 'amount_in_cents' => 0];
        }

        // SDK 将解密后的业务报文放在 resource.ciphertext 下（CallbackPlugin 的装配结果），
        // 顶层并没有 out_trade_no / amount 字段。
        $resource = $collection->get('resource', []);
        $decrypted = is_array($resource) ? ($resource['ciphertext'] ?? []) : [];
        $orderNo = is_array($decrypted) ? ($decrypted['out_trade_no'] ?? '') : '';
        $amount = is_array($decrypted) ? ($decrypted['amount'] ?? []) : [];
        $amountInCents = is_array($amount) ? (int) ($amount['total'] ?? 0) : 0;

        return [
            'verified' => true,
            'order_no' => is_string($orderNo) ? $orderNo : '',
            // 微信 V3 回调 amount.total 单位是「分」，内部统一用「毫」，故 ×10
            'amount_in_cents' => $amountInCents * 10,
        ];
    }

    /**
     * 构建 SDK 客户端：校验必需配置后注册。
     *
     * @throws RuntimeException 配置缺失
     */
    private function payClient(): Wechat
    {
        $appId = config('payment.wechat.app_id');
        $mchId = config('payment.wechat.mch_id');
        $mchSecretCert = config('payment.wechat.mch_secret_cert');
        $mchSecretKey = config('payment.wechat.mch_secret_key');

        if (! is_string($appId) || $appId === '') {
            throw new RuntimeException('Wechat app_id is not configured');
        }

        if (! is_string($mchId) || $mchId === '') {
            throw new RuntimeException('Wechat mch_id is not configured');
        }

        if (! is_string($mchSecretCert) || $mchSecretCert === '') {
            throw new RuntimeException('Wechat mch_secret_cert is not configured');
        }

        if (! is_string($mchSecretKey) || $mchSecretKey === '') {
            throw new RuntimeException('Wechat mch_secret_key is not configured');
        }

        $mchPublicCertPath = config('payment.wechat.mch_public_cert_path');
        $config = [
            'app_id' => $appId,
            'mch_id' => $mchId,
            'mch_secret_cert' => $mchSecretCert,
            'mch_secret_key' => $mchSecretKey,
            'notify_url' => config('payment.wechat.notify_url'),
        ];

        if (is_string($mchPublicCertPath) && $mchPublicCertPath !== '' && file_exists($mchPublicCertPath)) {
            $config['mch_public_cert_path'] = $mchPublicCertPath;
        }

        Pay::config([
            'wechat' => [
                'default' => $config,
            ],
        ]);

        return Pay::wechat();
    }
}
