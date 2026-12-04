<?php

declare(strict_types=1);

namespace App\Modules\Payment\Contracts;

interface PaymentGatewayInterface
{
    /**
     * 向指定账户转账。
     *
     * @param  string  $account  收款账户
     * @param  int  $amountInCents  金额（单位：毫，整数；1 元 = 1000 毫）
     */
    public function transfer(string $account, int $amountInCents): bool;

    /**
     * 创建支付订单，返回支付参数。
     *
     * @param  string  $orderNo  商户订单号
     * @param  int  $amountInCents  金额（单位：毫；1 元 = 1000 毫）
     * @param  string  $subject  订单标题
     * @return array 各网关格式不同，键名不做约束
     */
    public function createPayment(string $orderNo, int $amountInCents, string $subject): array;

    /**
     * 验证回调通知签名并解析订单数据。
     *
     * 微信 V3 的签名基于「原始报文 + Wechatpay-* 签名头」，只传解析后的数组无法验签，
     * 因此提供 $rawBody / $headers 两个可选入参；支付宝按参数排序验签，数组已足够。
     *
     * @param  array  $payload  回调数据（控制器解析后的数组）
     * @param  array<string, mixed>  $headers  原始请求头，键名大小写不敏感
     * @param  string|null  $rawBody  原始报文，null 表示调用方未提供（微信通道将验签失败）
     * @return array{verified: bool, order_no: string, amount_in_cents: int}
     */
    public function verifyNotify(array $payload, array $headers = [], ?string $rawBody = null): array;

    /**
     * 主动查询订单支付状态（同步查单兜底）。
     *
     * @param  string  $outTradeNo  商户订单号
     * @return array{paid: bool, trade_status?: string, raw?: array}
     */
    public function queryPayment(string $outTradeNo): array;
}
