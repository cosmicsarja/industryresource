import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  className,
}: {
  page: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;

  const start = totalItems !== undefined && pageSize ? (page - 1) * pageSize + 1 : null;
  const end = totalItems !== undefined && pageSize ? Math.min(page * pageSize, totalItems) : null;

  const pages: number[] = [];
  const rangeStart = Math.max(1, page - 2);
  const rangeEnd = Math.min(totalPages, page + 2);
  for (let p = rangeStart; p <= rangeEnd; p++) pages.push(p);

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row", className)}
    >
      {start !== null && end !== null && totalItems !== undefined ? (
        <p className="text-[13px] text-muted-text tabular-nums">
          Showing {start}–{end} of {totalItems}
        </p>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="touch"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Button>

        {rangeStart > 1 && (
          <>
            <Button
              variant={page === 1 ? "default" : "outline"}
              size="icon"
              className="h-11 w-11"
              onClick={() => onPageChange(1)}
            >
              1
            </Button>
            {rangeStart > 2 && <span className="px-1 text-muted-text">…</span>}
          </>
        )}

        {pages.map((p) => (
          <Button
            key={p}
            variant={p === page ? "default" : "outline"}
            size="icon"
            className="h-11 w-11 tabular-nums"
            aria-current={p === page ? "page" : undefined}
            onClick={() => onPageChange(p)}
          >
            {p}
          </Button>
        ))}

        {rangeEnd < totalPages && (
          <>
            {rangeEnd < totalPages - 1 && <span className="px-1 text-muted-text">…</span>}
            <Button
              variant={page === totalPages ? "default" : "outline"}
              size="icon"
              className="h-11 w-11 tabular-nums"
              onClick={() => onPageChange(totalPages)}
            >
              {totalPages}
            </Button>
          </>
        )}

        <Button
          variant="outline"
          size="touch"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
