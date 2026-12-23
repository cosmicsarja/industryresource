import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  to?: string;
  search?: Record<string, unknown>;
  params?: Record<string, string>;
}

export function Breadcrumbs({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb" className={cn("overflow-x-auto", className)}>
      <ol className="flex min-w-max items-center gap-1.5 text-[13px] text-muted-text">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-text" aria-hidden="true" />}
              {item.to && !isLast ? (
                <Link
                  to={item.to as never}
                  search={item.search as never}
                  params={item.params as never}
                  className="text-link hover:underline whitespace-nowrap"
                >
                  {item.label}
                </Link>
              ) : (
                <span className={cn("whitespace-nowrap", isLast && "font-medium text-ink")} aria-current={isLast ? "page" : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
