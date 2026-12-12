import { Link } from "@tanstack/react-router";
import { Heart, MessageCircleHeart, Minus, Plus, ShoppingBag, Star, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice, type Product } from "@/data/products";

interface Props {
  product: Product;
  qty: number;
  setQty: React.Dispatch<React.SetStateAction<number>>;
  favorited: boolean;
  toggleFavorite: () => void | Promise<void>;
  addToCart: () => void | Promise<void>;
  buyNow: () => void | Promise<void>;
  buying: boolean;
  /** 演示商品：不可进入交易链路，购买/加购按钮置灰。 */
  isDemo?: boolean;
}

const CATEGORY_LABEL: Record<Product["category"], string> = {
  drink: "茶饮器物",
  home: "家居织物",
  decor: "氛围陈设",
};

/**
 * 商品详情右侧信息与购买面板。
 * 从路由文件拆出，保持原有展示与交互不变。
 */
export function ProductPurchasePanel({
  product,
  qty,
  setQty,
  favorited,
  toggleFavorite,
  addToCart,
  buyNow,
  buying,
  isDemo = false,
}: Props) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <span className="rounded bg-clay/10 px-3 py-1 text-xs font-medium text-clay">
          {CATEGORY_LABEL[product.category]}
        </span>
        {product.featured && (
          <span className="rounded bg-clay px-3 py-1 text-xs font-semibold text-clay-foreground">
            精选
          </span>
        )}
      </div>

      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {product.name}
      </h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground">{product.detail}</p>

      {product.rating > 0 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1 font-medium text-ink">
            <Star className="size-4 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{product.reviews} 条评价</span>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {product.tags
          .filter((t) => !t.startsWith("http"))
          .map((tag) => (
            <span
              key={tag}
              className="rounded border border-border bg-card px-3 py-1 text-xs text-muted-foreground"
            >
              {tag}
            </span>
          ))}
      </div>

      <div className="mt-6 flex items-baseline gap-3 rounded-lg bg-background px-5 py-4">
        <span className="font-display text-3xl font-black text-clay">
          {formatPrice(product.price)}
        </span>
        {product.originalPrice > product.price && (
          <span className="text-sm text-muted-foreground line-through">
            {formatPrice(product.originalPrice)}
          </span>
        )}
        {product.originalPrice > product.price && (
          <span className="ml-auto rounded bg-clay/10 px-2.5 py-1 text-xs font-medium text-clay">
            立省 {formatPrice(product.originalPrice - product.price)}
          </span>
        )}
      </div>

      <div className="mt-6 flex items-center gap-4">
        <span className="text-sm font-medium text-ink">数量</span>
        <div className="flex items-center rounded border border-border bg-card">
          <button
            onClick={() => setQty((v) => Math.max(1, v - 1))}
            className="grid size-10 place-items-center rounded text-muted-foreground transition-colors hover:text-clay"
            aria-label="减少数量"
          >
            <Minus className="size-4" />
          </button>
          <span className="w-8 text-center font-semibold text-ink">{qty}</span>
          <button
            onClick={() => setQty((v) => v + 1)}
            className="grid size-10 place-items-center rounded text-muted-foreground transition-colors hover:text-clay"
            aria-label="增加数量"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button
          size="lg"
          className="flex-1 rounded px-6"
          onClick={() => void buyNow()}
          disabled={buying || isDemo}
        >
          <Zap className="size-4" />
          {isDemo ? "演示商品" : buying ? "提交中…" : "立即购买"}
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="flex-1 rounded px-6"
          onClick={() => void addToCart()}
          disabled={isDemo}
        >
          <ShoppingBag className="size-4" />
          加入购物车
        </Button>
        <Button
          size="lg"
          variant={favorited ? "default" : "outline"}
          className="flex-1 rounded px-6"
          onClick={() => void toggleFavorite()}
        >
          <Heart className={`size-4 ${favorited ? "fill-current" : ""}`} />
          {favorited ? "已收藏" : "收藏"}
        </Button>
        <Button asChild size="lg" variant="ghost" className="flex-1 rounded px-6">
          <Link to="/assistant">
            <MessageCircleHeart className="size-4 text-clay" />
            咨询导购
          </Link>
        </Button>
      </div>
    </div>
  );
}
