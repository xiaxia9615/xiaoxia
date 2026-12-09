<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// 对账超时未支付订单：主动查单兜底，防止回调丢失导致订单永远 pending
Schedule::command('orders:reconcile --minutes=5')->everyFiveMinutes();
