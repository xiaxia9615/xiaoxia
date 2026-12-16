<?php

declare(strict_types=1);

namespace Tests\Feature\Goods;

use App\Modules\Product\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoodsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_returns_only_on_sale_products(): void
    {
        Product::factory()->create(['status' => 1, 'name' => '上架商品']);
        Product::factory()->create(['status' => 0, 'name' => '下架商品']);

        $this->getJson('/api/v1/goods/index')
            ->assertOk()
            ->assertJsonPath('code', 0)
            ->assertJsonCount(1, 'data.list')
            ->assertJsonPath('data.list.0.name', '上架商品');
    }

    public function test_category_returns_fixed_list(): void
    {
        $this->getJson('/api/v1/goods/category')
            ->assertOk()
            ->assertJsonPath('code', 0)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', '技能服务')
            ->assertJsonPath('data.1.name', '普通商品');
    }
}
