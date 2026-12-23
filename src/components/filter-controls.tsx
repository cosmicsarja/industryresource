import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useState, type ReactNode } from "react";

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export function ActiveFilterChips({
  chips,
  onResetAll,
  className,
}: {
  chips: FilterChip[];
  onResetAll: () => void;
  className?: string;
}) {
  if (chips.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)} aria-label="Active filters">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[4px] border border-primary/25 bg-primary/10 px-2.5 py-1 text-[13px] font-medium text-primary hover:bg-primary/15 cursor-pointer"
        >
          <span>{chip.label}</span>
          <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="sr-only">Remove filter</span>
        </button>
      ))}
      <button
        type="button"
        onClick={onResetAll}
        className="px-1.5 text-[13px] font-semibold text-link hover:underline cursor-pointer"
      >
        Reset all
      </button>
    </div>
  );
}

export function ViewToggle({
  view,
  onChange,
}: {
  view: "grid" | "list";
  onChange: (next: "grid" | "list") => void;
}) {
  return (
    <div className="inline-flex overflow-hidden rounded-[4px] border border-input-border bg-surface" role="group" aria-label="View layout">
      <button
        type="button"
        onClick={() => onChange("grid")}
        aria-pressed={view === "grid"}
        aria-label="Grid view"
        className={cn(
          "grid h-10 w-10 place-items-center transition-colors cursor-pointer",
          view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-text hover:bg-muted hover:text-ink",
        )}
      >
        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onChange("list")}
        aria-pressed={view === "list"}
        aria-label="List view"
        className={cn(
          "grid h-10 w-10 place-items-center border-l border-input-border transition-colors cursor-pointer",
          view === "list" ? "bg-primary text-primary-foreground" : "text-muted-text hover:bg-muted hover:text-ink",
        )}
      >
        <List className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function MobileFilterSheet({
  title = "Filters",
  activeCount = 0,
  resultCount,
  onReset,
  children,
}: {
  title?: string;
  activeCount?: number;
  resultCount?: number;
  onReset: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="outline" size="touch" className="lg:hidden shrink-0">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] bg-primary px-1 text-[12px] font-bold text-primary-foreground tabular-nums">
              {activeCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="flex max-h-[88vh] flex-col p-0">
        <SheetHeader className="border-b border-border px-4 py-3 text-left">
          <div className="flex items-center justify-between pr-8">
            <SheetTitle className="font-display text-lg font-bold text-primary">{title}</SheetTitle>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="text-[13px] font-semibold text-link hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        <div className="border-t border-border bg-surface px-4 py-3 ir-safe-bottom">
          <Button type="button" size="lg" className="w-full" onClick={() => setOpen(false)}>
            {resultCount !== undefined ? `Show ${resultCount} result${resultCount === 1 ? "" : "s"}` : "Show results"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
