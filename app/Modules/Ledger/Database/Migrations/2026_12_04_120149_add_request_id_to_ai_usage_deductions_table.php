<?php

declare(strict_types=1);

namespace App\Modules\Ledger\Database\Migrations;

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ai_usage_deductions', function (Blueprint $table) {
            $table->string('request_id', 64)->nullable()->after('id');
            $table->unique(['user_id', 'request_id'], 'uniq_ai_deduction_request');
        });
    }

    public function down(): void
    {
        Schema::table('ai_usage_deductions', function (Blueprint $table) {
            $table->dropUnique('uniq_ai_deduction_request');
            $table->dropColumn('request_id');
        });
    }
};
