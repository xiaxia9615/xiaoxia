<?php

declare(strict_types=1);

namespace App\Modules\User\Database\Migrations;

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 将 users 表的 (provider, provider_id) 普通索引升级为唯一索引。
 *
 * 背景：AlipayController 等 OAuth 登录采用「先 first() 再 create()」写法，
 * 并发下可能重复创建同一第三方身份。执行前已核实库中无重复数据
 * （group by 后 having count > 1 为空）。
 *
 * 兼容性：普通邮箱/短信注册用户的 provider 为 NULL，MySQL 唯一索引
 * 允许存在多个 NULL，因此不影响既有注册用户。
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('users_provider_provider_id_index');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->unique(['provider', 'provider_id'], 'users_provider_provider_id_unique');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique('users_provider_provider_id_unique');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->index(['provider', 'provider_id'], 'users_provider_provider_id_index');
        });
    }
};
