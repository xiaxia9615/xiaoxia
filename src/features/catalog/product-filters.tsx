import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CATEGORIES, type CategoryId } from "@/data/products";
import { cn } from "@/lib/utils";

/**
 * 商品列表筛选区：分类按钮组 + 搜索输入框。
 * 从路由文件拆出，保持原有样式与交互不变。
 */
export function ProductFilters({
  category,
  onSelectCategory,
  query,
  onQueryChange,
}: {
  category?: CategoryId;
  onSelectCategory: (id: CategoryId) => void;
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelectCategory(c.id)}
            className={cn(
              "rounded border px-4 py-2 text-sm font-medium transition-colors",
              category === c.id
                ? "border-clay bg-clay text-clay-foreground"
                : "border-border bg-card text-muted-foreground hover:border-clay/40 hover:text-clay",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="relative lg:w-72">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="搜索好物、材质或标签"
          className="rounded pl-9"
        />
      </div>
    </div>
  );
}
