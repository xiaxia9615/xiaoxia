import { requireAuth } from "@/lib/auth/guard";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/account/auth-provider";
import { useRequireLogin } from "@/features/account/use-require-login";
import { SiteLayout } from "@/components/site/layout";
import { FavoritesGrid } from "@/features/catalog/favorites-grid";
import { fetchFavorites, setFavorite } from "@/lib/api";

export const Route = createFileRoute("/favorites")({
  beforeLoad: requireAuth,
  component: Favorites,
});

function Favorites() {
  const { user } = useAuth();

  const {
    data: favorites = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => fetchFavorites(),
    enabled: Boolean(user),
  });

  const ready = useRequireLogin("/favorites");
  if (!ready) {
    return null;
  }

  const removeFav = async (goodsId: number) => {
    await setFavorite(goodsId, false);
    refetch();
  };

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <header className="mb-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-clay">
            我的收藏
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">心仪好物</h1>
          <p className="mt-1 text-sm text-muted-foreground">把喜欢的都收进来，随时回来看看。</p>
        </header>

        <FavoritesGrid isLoading={isLoading} favorites={favorites} onRemove={removeFav} />
      </main>
    </SiteLayout>
  );
}
