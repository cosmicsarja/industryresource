import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { BuyNowBadge, EnquireBadge, StockStatusBadge, formatINR } from "./badges";
import { ZoneBadge } from "@/components/badges";
import { cn } from "@/lib/utils";

export interface MaterialCardData {
  id: string;
  slug: string;
  title: string;
  material_type: string | null;
  grade_or_spec: string | null;
  unit: string;
  price_per_unit: number | null;
  stock_quantity: number | null;
  is_in_stock: boolean | null;
  allow_online_payment: boolean | null;
  min_order_quantity: number | null;
  zone: string | null;
  primary_photo?: string | null;
}

export function MaterialCard({ m, layout = "grid" }: { m: MaterialCardData; layout?: "grid" | "list" }) {
  return (
    <Card
      className={cn(
        "group flex overflow-hidden",
        layout === "list" ? "flex-col sm:flex-row" : "flex-col h-full",
      )}
    >
      <Link
        to="/materials/$slug"
        params={{ slug: m.slug }}
        className={cn("flex min-w-0 flex-1", layout === "list" ? "flex-col sm:flex-row" : "flex-col")}
      >
        <div
          className={cn(
            "relative overflow-hidden border-b border-border bg-muted shrink-0",
            layout === "list" ? "w-full sm:w-52 aspect-[16/10] sm:aspect-auto sm:border-b-0 sm:border-r" : "aspect-[16/10]",
          )}
        >
          {m.primary_photo ? (
            <img
              src={m.primary_photo}
              alt={m.title}
              width={480}
              height={300}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-text">
              <Package className="h-10 w-10" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-[13px] font-medium">{m.material_type || "Material / spare"}</span>
            </div>
          )}
          <div className="absolute left-2.5 top-2.5">
            {m.allow_online_payment ? <BuyNowBadge /> : <EnquireBadge />}
          </div>
        </div>
        <CardContent className="flex flex-1 flex-col gap-2 p-4 min-w-0">
          <h3 className="font-display text-base font-semibold leading-snug text-ink line-clamp-2">{m.title}</h3>
          {(m.material_type || m.grade_or_spec) && (
            <p className="text-[13px] text-muted-text line-clamp-1">
              {[m.material_type, m.grade_or_spec].filter(Boolean).join(" · ")}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-lg font-bold text-primary tabular-nums">
              {m.price_per_unit ? `${formatINR(m.price_per_unit)} / ${m.unit}` : "Ask for price"}
            </div>
            <StockStatusBadge inStock={!!m.is_in_stock} qty={m.stock_quantity ? Number(m.stock_quantity) : null} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-text">
            <ZoneBadge zone={m.zone} />
            {m.min_order_quantity ? (
              <span className="tabular-nums">
                Min order: {m.min_order_quantity} {m.unit}
              </span>
            ) : null}
          </div>
        </CardContent>
      </Link>
      <div
        className={cn(
          "border-t border-border p-3 shrink-0",
          layout === "list" && "sm:flex sm:w-40 sm:items-center sm:border-t-0 sm:border-l",
        )}
      >
        <Button asChild size="touch" className="w-full" variant="outline">
          <Link to="/materials/$slug" params={{ slug: m.slug }}>
            View details
          </Link>
        </Button>
      </div>
    </Card>
  );
}
