import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export function ProductBreadcrumb({ name }: { name: string }) {
  return (
    <nav className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          <Link to="/" className="transition-colors hover:text-clay">
            首页
          </Link>
        </li>
        <li>
          <ChevronRight className="size-4" />
        </li>
        <li>
          <Link to="/products" className="transition-colors hover:text-clay">
            全部好物
          </Link>
        </li>
        <li>
          <ChevronRight className="size-4" />
        </li>
        <li className="text-ink">{name}</li>
      </ol>
    </nav>
  );
}
