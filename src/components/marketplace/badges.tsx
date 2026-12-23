import { cn } from "@/lib/utils";

const conditionMap: Record<string, { label: string; cls: string }> = {
  new: { label: "New", cls: "border-success/25 bg-success-bg text-success" },
  like_new: { label: "Like new", cls: "border-primary/25 bg-primary/10 text-primary" },
  used_good: { label: "Used – good", cls: "border-premium/25 bg-premium-bg text-premium" },
  used_fair: { label: "Used – fair", cls: "border-border bg-secondary text-ink" },
  for_parts: { label: "For parts", cls: "border-border bg-muted text-muted-text" },
};

export function ConditionBadge({ condition, className }: { condition: string; className?: string }) {
  const m = conditionMap[condition] ?? conditionMap.for_parts;
  return (
    <span className={cn("inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[13px] font-semibold leading-tight", m.cls, className)}>
      {m.label}
    </span>
  );
}

export function StockStatusBadge({ inStock, qty }: { inStock: boolean; qty?: number | null }) {
  if (!inStock) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-danger/25 bg-danger-bg px-2 py-0.5 text-[13px] font-semibold leading-tight text-danger">
        Out of stock
      </span>
    );
  }
  const low = qty != null && qty > 0 && qty <= 5;
  if (low) {
    return (
      <span className="inline-flex items-center rounded-[4px] border border-premium/25 bg-premium-bg px-2 py-0.5 text-[13px] font-semibold leading-tight text-premium tabular-nums">
        Low stock ({qty})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-[4px] border border-success/25 bg-success-bg px-2 py-0.5 text-[13px] font-semibold leading-tight text-success">
      In stock
    </span>
  );
}

export function BuyNowBadge() {
  return (
    <span className="inline-flex items-center rounded-[4px] border border-primary/25 bg-primary px-2 py-0.5 text-[13px] font-semibold leading-tight text-primary-foreground">
      Buy online
    </span>
  );
}

export function EnquireBadge() {
  return (
    <span className="inline-flex items-center rounded-[4px] border border-border bg-surface px-2 py-0.5 text-[13px] font-semibold leading-tight text-muted-text">
      Ask for price
    </span>
  );
}

export function formatINR(value?: number | null) {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    Number(value),
  );
}
