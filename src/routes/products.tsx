import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { SiteLayout } from "@/components/site/layout";
import { ProductFilters } from "@/features/catalog/product-filters";
import { ProductGrid } from "@/features/catalog/product-grid";
import { type CategoryId } from "@/data/products";
import { fetchProducts } from "@/lib/api";

interface ProductsSearch {
  category?: CategoryId;
}

export const Route = createFileRoute("/products")({
  validateSearch: (search: Record<string, unknown>): ProductsSearch => ({
    category:
      search.category === "drink" ||
      search.category === "home" ||
      search.category === "decor"
        ? search.category
        : undefined,
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const { category } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState("");

  const { data, isFetching } = useQuery({
    queryKey: ["products", category ?? "all"],
    queryFn: () => fetchProducts({ category }),
  });

  const selectCategory = (id: CategoryId) => {
    void navigate({
      search: { category: id === "all" ? undefined : id },
    });
  };

  const filtered = useMemo(() => {
    const list = data?.list ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [data, query]);

  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-12 sm:px-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-clay">
          全部好物
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
          用心挑选的生活好物
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          从器物到织物，每一件都经过认真甄选。也可以问问 AI 导购，让它帮你拿主意。
        </p>

        <ProductFilters
          category={category}
          onSelectCategory={selectCategory}
          query={query}
          onQueryChange={setQuery}
        />

        <p className="mt-6 text-sm text-muted-foreground">
          共 {isFetching ? "…" : filtered.length} 件好物
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <ProductGrid isFetching={isFetching} products={filtered} />
      </section>
    </SiteLayout>
  );
}
