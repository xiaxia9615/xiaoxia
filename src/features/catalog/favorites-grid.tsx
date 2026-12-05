import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { AppImage } from "@/components/system/app-image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/data/products";
import type { FavoriteItem } from "@/lib/api/goods";

/**
 * 收藏列表三态展示：加载骨架、空态引导、收藏卡片网格。
 * 从路由文件拆出，保持原有样式与文案不变。
 */
export function FavoritesGrid({
  isLoading,
  favorites,
  onRemove,
}: {
  isLoading: boolean;
  favorites: FavoriteItem[];
  onRemove: (goodsId: number) => void | Promise<void>;
}) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-xl" />
        ))}
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed bg-card/60 py-20 text-center">
        <Heart className="size-10 text-muted-foreground/40" />
        <p className="mt-4 font-display text-xl text-foreground">还没有收藏</p>
        <p className="mt-1 text-sm text-muted-foreground">逛逛商品，把喜欢的收藏起来吧。</p>
        <Button asChild className="mt-6 rounded px-6">
          <Link to="/products">
            <ShoppingBag className="size-4" /> 去逛逛
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {favorites.map((f) => (
        <article key={f.goods_id} className="overflow-hidden rounded-xl border bg-card">
          <Link to={`/products/${f.goods_id}`} className="block">
            {f.image ? (
              <AppImage
                src={f.image}
                alt={f.name}
                className="aspect-square w-full object-cover"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center bg-surface text-muted-foreground">
                {f.name}
              </div>
            )}
          </Link>
          <div className="p-4">
            <Link
              to={`/products/${f.goods_id}`}
              className="font-medium text-foreground line-clamp-1"
            >
              {f.name}
            </Link>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-clay">
                {typeof f.price === "number" ? formatPrice(f.price) : ""}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => void onRemove(f.goods_id)}
              >
                <Heart className="mr-1 size-4 fill-clay text-clay" /> 取消
              </Button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
