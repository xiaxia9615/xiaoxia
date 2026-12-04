<?php

declare(strict_types=1);

namespace Tests\Feature\Product;

use App\Modules\Product\Models\Category;
use App\Modules\Product\Models\Product;
use App\Modules\Product\Services\CategoryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Product 模块 API 与服务测试。
 *
 * 覆盖两处容易回归的过滤语义：
 * 1. 商品列表/详情只暴露 type=2（商品）且 status=1（上架），技能与下架商品不得泄漏到前台
 * 2. 分类列表只返回 status=1 的启用分类
 * 另覆盖 CategoryService::delete 的「有子分类禁止删除」保护。
 */
final class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_only_returns_listed_goods(): void
    {
        Product::factory()->create(['type' => 2, 'status' => 1, 'name' => 'listed-goods']);
        Product::factory()->create(['type' => 2, 'status' => 0, 'name' => 'pending-goods']);
        Product::factory()->create(['type' => 1, 'status' => 1, 'name' => 'skill-item']);

        $response = $this->getJson('/api/v1/products');

        $response->assertOk();
        $response->assertJsonPath('code', 0);
        $names = collect($response->json('data.data'))->pluck('name');
        $this->assertTrue($names->contains('listed-goods'));
        $this->assertFalse($names->contains('pending-goods'));
        $this->assertFalse($names->contains('skill-item'));
    }

    public function test_show_returns_goods_detail(): void
    {
        $product = Product::factory()->create(['type' => 2, 'status' => 1]);

        $response = $this->getJson('/api/v1/products/'.$product->id);

        $response->assertOk();
        $response->assertJsonPath('code', 0);
        $response->assertJsonPath('data.id', $product->id);
    }

    public function test_show_returns_404_for_missing_product(): void
    {
        $this->getJson('/api/v1/products/999999')
            ->assertStatus(404)
            ->assertJsonPath('code', 1);
    }

    public function test_show_hides_skill_type_product(): void
    {
        $skill = Product::factory()->create(['type' => 1, 'status' => 1]);

        $this->getJson('/api/v1/products/'.$skill->id)->assertStatus(404);
    }

    public function test_categories_only_returns_active(): void
    {
        Category::create(['name' => 'active-cat', 'slug' => 'active-cat', 'parent_id' => 0, 'sort' => 1, 'status' => 1]);
        Category::create(['name' => 'hidden-cat', 'slug' => 'hidden-cat', 'parent_id' => 0, 'sort' => 2, 'status' => 0]);

        $response = $this->getJson('/api/v1/products/categories');

        $response->assertOk();
        $response->assertJsonPath('code', 0);
        $names = collect($response->json('data'))->pluck('name');
        $this->assertTrue($names->contains('active-cat'));
        $this->assertFalse($names->contains('hidden-cat'));
    }

    public function test_category_service_blocks_delete_when_has_children(): void
    {
        $parent = Category::create(['name' => 'parent', 'slug' => 'parent', 'parent_id' => 0, 'sort' => 1, 'status' => 1]);
        Category::create(['name' => 'child', 'slug' => 'child', 'parent_id' => $parent->id, 'sort' => 1, 'status' => 1]);

        $result = app(CategoryService::class)->delete($parent->id);

        $this->assertFalse($result);
        $this->assertDatabaseHas('categories', ['id' => $parent->id]);
    }

    public function test_category_service_deletes_leaf(): void
    {
        $leaf = Category::create(['name' => 'leaf', 'slug' => 'leaf', 'parent_id' => 0, 'sort' => 1, 'status' => 1]);

        $result = app(CategoryService::class)->delete($leaf->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('categories', ['id' => $leaf->id]);
    }

    public function test_category_service_delete_returns_false_for_missing(): void
    {
        $this->assertFalse(app(CategoryService::class)->delete(999999));
    }
}
