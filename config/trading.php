<?php

declare(strict_types=1);

return [
    /**
     * 支付/计费功能总开关。
     * false 时：发起支付、技能计费调用 返回 403。
     * 保留：商品/技能展示、购物车、下单预览、注册登录、个人中心。
     */
    'enabled' => (bool) env('TRADING_ENABLED', false),
];
