import { BadgeCheck, Award, MapPin, Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Show ONLY when database says `is_verified === true`. */
export function VerifiedBadge({ className, label = "Verified" }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] border border-success/25 bg-success-bg px-2 py-0.5 text-[13px] font-semibold leading-tight text-success",
        className,
      )}
    >
      <BadgeCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      {label}
    </span>
  );
}

export function FeaturedBadge({ className, label = "Featured" }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] border border-premium/25 bg-premium-bg px-2 py-0.5 text-[13px] font-semibold leading-tight text-premium",
        className,
      )}
    >
      <Award className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      {label}
    </span>
  );
}

export function PlanBadge({ plan, className }: { plan: string; className?: string }) {
  const normalized = (plan || "free").toLowerCase();
  if (normalized === "free") return null;

  const isPremiumTier = normalized === "premium" || normalized === "gold";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[13px] font-semibold leading-tight capitalize",
        isPremiumTier
          ? "border-premium/25 bg-premium-bg text-premium"
          : "border-primary/25 bg-primary/10 text-primary",
        className,
      )}
    >
      {normalized}
    </span>
  );
}

export function ZoneBadge({ zone, className }: { zone?: string | null; className?: string }) {
  if (!zone) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] border border-border bg-page px-2 py-0.5 text-[13px] font-medium leading-tight text-muted-text",
        className,
      )}
    >
      <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {zone}
    </span>
  );
}

/** Never renders 0.0 (0) — returns null if there are no reviews yet. */
export function StarRating({
  value,
  count,
  size = "sm",
  showEmpty = false,
}: {
  value: number;
  count?: number;
  size?: "sm" | "md";
  showEmpty?: boolean;
}) {
  if (!showEmpty && (!count || count <= 0 || !value || value <= 0)) {
    return null;
  }

  const px = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <div className="inline-flex items-center gap-1 text-[13px]" aria-label={`Rated ${value.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ""}`}>
      <Star className={cn(px, "fill-premium text-premium shrink-0")} aria-hidden="true" />
      <span className="font-semibold tabular-nums text-ink">{value.toFixed(1)}</span>
      {count !== undefined && count > 0 && (
        <span className="text-muted-text tabular-nums">({count})</span>
      )}
    </div>
  );
}
