import { AlertCircle, Factory, RefreshCw, type LucideIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = Factory,
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  primaryAction?: { label: string; to?: string; onClick?: () => void; variant?: "default" | "action" | "outline" };
  secondaryAction?: { label: string; to?: string; onClick?: () => void; variant?: "default" | "action" | "outline" };
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[6px] border border-dashed border-input-border bg-surface px-6 py-10 text-center",
        className,
      )}
    >
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-[4px] border border-border bg-muted text-muted-text">
        <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {description && <p className="mx-auto mt-1 max-w-md text-sm text-muted-text">{description}</p>}
      {(primaryAction || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {primaryAction &&
            (primaryAction.to ? (
              <Button asChild size="touch" variant={primaryAction.variant ?? "default"}>
                <Link to={primaryAction.to as never}>{primaryAction.label}</Link>
              </Button>
            ) : (
              <Button size="touch" variant={primaryAction.variant ?? "default"} onClick={primaryAction.onClick}>
                {primaryAction.label}
              </Button>
            ))}
          {secondaryAction &&
            (secondaryAction.to ? (
              <Button asChild size="touch" variant={secondaryAction.variant ?? "outline"}>
                <Link to={secondaryAction.to as never}>{secondaryAction.label}</Link>
              </Button>
            ) : (
              <Button size="touch" variant={secondaryAction.variant ?? "outline"} onClick={secondaryAction.onClick}>
                {secondaryAction.label}
              </Button>
            ))}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Couldn't load data",
  description = "Please check your connection and try again.",
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-[6px] border border-danger/30 bg-danger-bg px-6 py-8 text-center",
        className,
      )}
    >
      <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-[4px] border border-danger/25 bg-surface text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-text">{description}</p>
      {onRetry && (
        <Button size="touch" variant="outline" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  );
}

export function VendorCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-[6px] border border-border bg-surface">
      <div className="aspect-[16/10] bg-muted" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-3/4 rounded-[4px] bg-muted" />
        <div className="flex gap-2">
          <div className="h-4 w-24 rounded-[4px] bg-muted" />
          <div className="h-4 w-20 rounded-[4px] bg-muted" />
        </div>
        <div className="h-14 w-full rounded-[4px] bg-muted" />
        <div className="flex gap-2 pt-2">
          <div className="h-10 flex-1 rounded-[4px] bg-muted" />
          <div className="h-10 flex-1 rounded-[4px] bg-muted" />
        </div>
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-[6px] border border-border bg-surface">
      <div className="aspect-[16/10] bg-muted" />
      <div className="space-y-2.5 p-4">
        <div className="h-4 w-4/5 rounded-[4px] bg-muted" />
        <div className="h-4 w-1/2 rounded-[4px] bg-muted" />
        <div className="h-6 w-1/3 rounded-[4px] bg-muted" />
        <div className="h-10 w-full rounded-[4px] bg-muted" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-[6px] border border-border bg-surface">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 border-b border-border p-4 last:border-b-0">
          <div className="h-4 flex-1 rounded-[4px] bg-muted" />
          <div className="hidden h-4 w-24 rounded-[4px] bg-muted md:block" />
          <div className="hidden h-4 w-24 rounded-[4px] bg-muted md:block" />
          <div className="h-9 w-24 rounded-[4px] bg-muted" />
        </div>
      ))}
    </div>
  );
}
