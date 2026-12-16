<?php

use App\Http\Controllers\Admin\AdminAiProviderController;
use App\Http\Controllers\Admin\AdminApiCallController;
use App\Http\Controllers\Admin\AdminApiKeyController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminFinanceController;
use App\Http\Controllers\Admin\AdminLedgerController;
use App\Http\Controllers\Admin\AdminOrderController;
use App\Http\Controllers\Admin\AdminProductController;
use App\Http\Controllers\Admin\AdminProductCoverController;
use App\Http\Controllers\Admin\AdminSkillController;
use App\Http\Controllers\Admin\AdminSystemController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Admin\AdminWalletController;
use App\Http\Controllers\Api\PaymentNotifyController;
use App\Http\Controllers\UserProfileController;
use App\Modules\Address\Http\Controllers\AddressController;
use App\Modules\Aftersale\Http\Controllers\AftersaleController;
use App\Modules\Article\Http\Controllers\ArticleController;
use App\Modules\Browse\Http\Controllers\BrowseController;
use App\Modules\Cart\Http\Controllers\CartController;
use App\Modules\Comment\Http\Controllers\CommentController;
use App\Modules\Favor\Http\Controllers\FavorController;
use App\Modules\Goods\Http\Controllers\GoodsController;
use App\Modules\Message\Http\Controllers\MessageController;
use App\Modules\Order\Http\Controllers\OrderController;
use App\Modules\Product\Http\Controllers\CategoryController;
use App\Modules\Product\Http\Controllers\ProductController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    $checks = [
        'db' => rescue(fn () => DB::select('SELECT 1') !== null, false),
        'cache' => rescue(fn () => Cache::put('health_probe', 1, 5) !== false, false),
    ];
    $ok = ! in_array(false, $checks, true);

    return response()->json(
        ['status' => $ok ? 'ok' : 'down', 'checks' => $checks],
        $ok ? 200 : 503
    );
});

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('uid.auth');

Route::prefix('v1/payment/notify')->group(function (): void {
    Route::post('/wechat', [PaymentNotifyController::class, 'wechat']);
    Route::post('/alipay', [PaymentNotifyController::class, 'alipay']);

    if (config('payment.allow_mock')) {
        Route::post('/mock', [PaymentNotifyController::class, 'mock']);
    }
});

// ===== 公开路由（无需登录） =====

Route::prefix('v1')->group(function (): void {
    // Article（文章）
    Route::get('article/index', [ArticleController::class, 'index']);
    Route::get('article/category', [ArticleController::class, 'category']);
    Route::get('article/detail', [ArticleController::class, 'detail']);

    // Goods（商品）
    Route::get('goods/index', [GoodsController::class, 'index']);
    Route::get('goods/category', [GoodsController::class, 'category']);
    Route::get('goods/detail', [GoodsController::class, 'detail']);
    Route::get('products/categories', [ProductController::class, 'categories']);
    Route::get('products/categories/tree', [CategoryController::class, 'tree']);

    // Comment（评论 — 公开可读）
    Route::get('comments/index', [CommentController::class, 'index']);

    // Security
    Route::get('security/publickey', function () {
        return response()->json(['code' => 0, 'msg' => 'ok', 'data' => []]);
    });

    // Verify
    Route::post('verify/send', function () {
        return response()->json(['code' => 0, 'msg' => 'ok', 'data' => []]);
    });

    // 重置密码（匿名接口，60 秒限流）
    Route::post('user/reset-password/send', [UserProfileController::class, 'sendResetCode'])
        ->middleware('throttle.user_or_ip:sms_per_minute');
    Route::post('user/reset-password', [UserProfileController::class, 'resetPassword']);
});

// ===== 需登录路由 =====

Route::middleware('uid.auth')->prefix('v1')->group(function (): void {
    // Cart（购物车）
    Route::get('cart/index', [CartController::class, 'index']);
    Route::post('cart/save', [CartController::class, 'save']);
    Route::post('cart/delete', [CartController::class, 'delete']);

    // Address（收货地址）
    Route::get('address/index', [AddressController::class, 'index']);
    Route::post('address/save', [AddressController::class, 'save']);
    Route::post('address/delete', [AddressController::class, 'delete']);
    Route::post('address/default', [AddressController::class, 'setDefault']);

    // Favor（收藏）
    Route::get('favor/index', [FavorController::class, 'index']);
    Route::get('favor/status', [FavorController::class, 'status']);
    Route::post('favor/save', [FavorController::class, 'save']);
    Route::post('favor/delete', [FavorController::class, 'delete']);

    // Message（消息）
    Route::get('message/index', [MessageController::class, 'index']);
    Route::get('message/unread', [MessageController::class, 'unread']);
    Route::post('message/read', [MessageController::class, 'read']);

    // Browse（浏览历史）
    Route::get('browse/index', [BrowseController::class, 'index']);

    // Aftersale（售后）
    Route::get('aftersale/index', [AftersaleController::class, 'index']);
    Route::post('aftersale/save', [AftersaleController::class, 'save']);
    Route::post('aftersale/cancel', [AftersaleController::class, 'cancel']);

    // Order（订单：额外接口，补充现有的 v1/orders）
    Route::get('order/index', [OrderController::class, 'orderIndex']);
    Route::get('order/detail', [OrderController::class, 'orderDetail']);
    Route::post('order/cancel', [OrderController::class, 'orderCancel']);
    Route::post('order/delete', [OrderController::class, 'orderDelete']);

    // User（用户：资料 / 密码 / 积分）
    Route::get('user/profile', [UserProfileController::class, 'profile']);
    Route::post('user/update', [UserProfileController::class, 'update']);
    Route::post('user/password', [UserProfileController::class, 'password']);
    Route::get('user/integral', [UserProfileController::class, 'integral']);

    // 原有路由（保留）
    Route::get('orders', [OrderController::class, 'index']);
    Route::get('orders/{id}', [OrderController::class, 'show'])->whereNumber('id');
    Route::get('orders/{id}/status', [OrderController::class, 'status'])->whereNumber('id');
    Route::post('orders/{id}/accept', [OrderController::class, 'accept']);
    Route::post('orders/{id}/deliver', [OrderController::class, 'deliver']);
    Route::post('orders/{id}/confirm', [OrderController::class, 'confirm']);

    // Admin（管理员接口，仅管理员可用：admin 中间件校验 is_admin）
    Route::middleware(['admin', 'throttle.user_or_ip:admin_per_minute'])->group(function (): void {
        Route::get('admin/orders', [AdminOrderController::class, 'apiIndex']);
        Route::get('admin/orders/export', [AdminOrderController::class, 'apiExport']);
        Route::get('admin/orders/{id}', [AdminOrderController::class, 'apiShow'])->whereNumber('id');
        Route::post('admin/orders/{id}/ship', [AdminOrderController::class, 'apiShip'])->whereNumber('id');
        Route::get('admin/orders/{id}/tracking', [AdminOrderController::class, 'apiTracking'])->whereNumber('id');
        Route::get('admin/dashboard/stats', [AdminDashboardController::class, 'apiStats']);
        Route::get('admin/users', [AdminUserController::class, 'apiIndex']);
        Route::get('admin/users/{id}', [AdminUserController::class, 'apiShow'])->whereNumber('id');
        Route::patch('admin/users/{id}/roles', [AdminUserController::class, 'apiUpdateRoles'])->whereNumber('id');
        Route::patch('admin/users/{id}/ban', [AdminUserController::class, 'apiToggleBan'])->whereNumber('id');
        Route::get('admin/products', [AdminProductController::class, 'apiIndex']);
        Route::get('admin/categories', [CategoryController::class, 'index']);
        Route::post('admin/categories', [CategoryController::class, 'store']);
        Route::put('admin/categories/{id}', [CategoryController::class, 'update'])->whereNumber('id');
        Route::delete('admin/categories/{id}', [CategoryController::class, 'destroy'])->whereNumber('id');
        Route::post('admin/products', [AdminProductController::class, 'apiStore']);
        Route::put('admin/products/{id}', [AdminProductController::class, 'apiUpdate'])->whereNumber('id');
        Route::patch('admin/products/{id}/status', [AdminProductController::class, 'apiToggleStatus'])->whereNumber('id');
        Route::post('admin/products/{id}/force-archive', [AdminProductController::class, 'apiForceArchive'])->whereNumber('id');
        Route::post('admin/products/upload-cover', [AdminProductCoverController::class, 'store']);
        // 财务专属：叠加 finance 中间件（is_finance 或 is_super_admin），与 admin 形成双层校验。
        // 无此中间件时任何管理员都能审批提现出账，职责分离形同虚设。
        Route::middleware('finance')->group(function (): void {
            Route::get('admin/finance/recharges', [AdminFinanceController::class, 'apiRecharges']);
            Route::get('admin/finance/withdrawals', [AdminFinanceController::class, 'apiWithdrawals']);
            Route::post('admin/finance/withdrawals/{id}/approve', [AdminFinanceController::class, 'apiApprove'])->whereNumber('id');
            Route::post('admin/finance/withdrawals/{id}/reject', [AdminFinanceController::class, 'apiReject'])->whereNumber('id');
        });

        // AI 供应商（api_key 脱敏输出，留空保留原值）
        Route::get('admin/ai-providers', [AdminAiProviderController::class, 'apiIndex']);
        Route::patch('admin/ai-providers/{id}', [AdminAiProviderController::class, 'apiUpdate'])->whereNumber('id');

        // 技能（列表 / 待审核列表 / 上下架切换）
        Route::get('admin/skills', [AdminSkillController::class, 'apiIndex']);
        Route::get('admin/skills/pending', [AdminSkillController::class, 'apiPendingIndex']);
        Route::patch('admin/skills/{id}/status', [AdminSkillController::class, 'apiToggleStatus'])->whereNumber('id');

        // 账本（账户列表 / 流水 / 统计）
        Route::get('admin/ledger/accounts', [AdminLedgerController::class, 'apiIndex']);
        Route::get('admin/ledger/accounts/{id}/entries', [AdminLedgerController::class, 'apiEntries'])->whereNumber('id');
        Route::get('admin/ledger/stats', [AdminLedgerController::class, 'apiStats']);

        // 钱包（列表 / 交易记录）
        Route::get('admin/wallets', [AdminWalletController::class, 'apiIndex']);
        Route::get('admin/wallets/{id}/transactions', [AdminWalletController::class, 'apiTransactions'])->whereNumber('id');

        // API Keys（key 脱敏输出 / 吊销）
        Route::get('admin/api-keys', [AdminApiKeyController::class, 'apiIndex']);
        Route::delete('admin/api-keys/{id}', [AdminApiKeyController::class, 'apiRevoke'])->whereNumber('id');

        // 调用流水
        Route::get('admin/api-calls', [AdminApiCallController::class, 'apiIndex']);
        // 系统（健康 / 队列 / 重试 / 备份 / 日志）
        Route::get('admin/system/health', [AdminSystemController::class, 'apiHealth']);
        Route::get('admin/system/queue', [AdminSystemController::class, 'apiQueueStats']);
        Route::post('admin/system/queue/retry', [AdminSystemController::class, 'apiRetryJob']);
        Route::get('admin/system/backups', [AdminSystemController::class, 'apiBackups']);
        Route::get('admin/system/logs', [AdminSystemController::class, 'apiLogs']);
    });
});

if (config('app.env') !== 'production') {
    // 开发阶段兜底，防止前端未开发接口报 404
    Route::fallback(function (Request $request) {
        if ($request->is('api/*')) {
            return response()->json([
                'code' => 0,
                'msg' => 'mock data',
                'data' => [],
            ]);
        }

        abort(404);
    });
}
