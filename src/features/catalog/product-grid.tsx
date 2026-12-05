import { Link } from "@tanstack/react-router";
import { MessageCircleHeart, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Product } from "@/data/products";
import { ProductCard } from "@/features/catalog/product-card";

/**
 * 商品列表三态展示：加载骨架、商品网格、空结果提示。
 * 从路由文件拆出，保持原有样式与文案不变。
 */
export function ProductGrid({
  isFetching,
  products,
}: {
  isFetching: boolean;
  products: Product[];
}) {
  if (isFetching) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-border/70 bg-card">
            <Skeleton className="aspect-square w-full rounded-none" />
            <div className="space-y-2 p-5">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length > 0) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-20 text-center">
      <Search className="size-8 text-muted-foreground" />
      <h2 className="mt-4 font-display text-lg font-semibold text-ink">没有找到匹配的好物</h2>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">
        换个关键词，或让 AI 导购助手帮你找找看。
      </p>
      <Button asChild variant="outline" className="mt-6 rounded">
        <Link to="/assistant">
          <MessageCircleHeart className="size-4" />
          问问 AI 导购
        </Link>
      </Button>
    </div>
  );
}
