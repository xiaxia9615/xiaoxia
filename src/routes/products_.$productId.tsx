import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CommentsSection } from "@/features/catalog/comments-section";
import { ProductBreadcrumb } from "@/features/catalog/product-breadcrumb";
import { ProductGallery } from "@/features/catalog/product-gallery";
import { ProductPurchasePanel } from "@/features/catalog/product-purchase-panel";
import { useProductDetail } from "@/features/catalog/use-product-detail";

export const Route = createFileRoute("/products_/$productId")({
  component: ProductDetail,
});

function ProductDetail() {
  const { productId } = Route.useParams();
  const {
    product,
    isFetching,
    favorited,
    toggleFavorite,
    addToCart,
    buyNow,
    buying,
    qty,
    setQty,
  } = useProductDetail(productId);

  if (isFetching && !product) {
    return (
      <SiteLayout>
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-14">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-4 pt-4">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-14 w-1/2" />
          </div>
        </div>
      </SiteLayout>
    );
  }

  if (!product) {
    return (
      <SiteLayout>
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-28 text-center">
          <h1 className="font-display text-2xl font-bold text-ink">商品不存在</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            该商品可能已下架或链接有误。
          </p>
          <Button asChild className="mt-6 rounded">
            <Link to="/products">返回选购</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  const gallery =
    product.images && product.images.length > 0 ? product.images : [product.image];

  return (
    <SiteLayout>
      <ProductBreadcrumb name={product.name} />

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-14">
        <ProductGallery images={gallery} name={product.name} />
        <ProductPurchasePanel
          product={product}
          qty={qty}
          setQty={setQty}
          favorited={favorited}
          toggleFavorite={toggleFavorite}
          addToCart={addToCart}
          buyNow={buyNow}
          buying={buying}
        />
      </section>

      <CommentsSection goodsId={Number(product.id)} />
    </SiteLayout>
  );
}
