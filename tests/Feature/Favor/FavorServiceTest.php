<?php

declare(strict_types=1);

namespace Tests\Feature\Favor;

use App\Models\User;
use App\Modules\Favor\Models\Favorite;
use App\Modules\Favor\Services\FavorService;
use App\Modules\Product\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FavorServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_save_returns_true_on_first_favorite(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create();

        $created = app(FavorService::class)->save($user->id, $product->id);

        $this->assertTrue($created);
        $this->assertDatabaseHas('favorites', [
            'user_id' => $user->id,
            'product_id' => $product->id,
        ]);
    }

    public function test_save_is_idempotent(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create();
        $service = app(FavorService::class);

        $first = $service->save($user->id, $product->id);
        $second = $service->save($user->id, $product->id);

        $this->assertTrue($first);
        $this->assertFalse($second);
        $this->assertSame(
            1,
            Favorite::where('user_id', $user->id)->where('product_id', $product->id)->count(),
        );
    }

    public function test_is_favorited_reflects_save(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create();
        $service = app(FavorService::class);

        $this->assertFalse($service->isFavorited($user->id, $product->id));
        $service->save($user->id, $product->id);
        $this->assertTrue($service->isFavorited($user->id, $product->id));
    }

    public function test_delete_removes_favorite(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create();
        $service = app(FavorService::class);
        $service->save($user->id, $product->id);

        $ok = $service->delete($user->id, $product->id);

        $this->assertTrue($ok);
        $this->assertFalse($service->isFavorited($user->id, $product->id));
    }

    public function test_delete_returns_false_when_not_favorited(): void
    {
        $user = User::factory()->create();
        $product = Product::factory()->create();

        $ok = app(FavorService::class)->delete($user->id, $product->id);

        $this->assertFalse($ok);
    }

    public function test_paginate_returns_only_own_favorites(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();
        $productA = Product::factory()->create();
        $productB = Product::factory()->create();
        $service = app(FavorService::class);
        $service->save($userA->id, $productA->id);
        $service->save($userB->id, $productB->id);

        $list = $service->paginate($userA->id);

        $this->assertSame(1, $list->total());
        $this->assertSame($productA->id, $list->items()[0]->product_id);
    }

    public function test_cannot_delete_others_favorite(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $product = Product::factory()->create();
        $service = app(FavorService::class);
        $service->save($owner->id, $product->id);

        // 按 user_id 过滤，别人删不掉
        $ok = $service->delete($other->id, $product->id);

        $this->assertFalse($ok);
        $this->assertTrue($service->isFavorited($owner->id, $product->id));
    }
}
