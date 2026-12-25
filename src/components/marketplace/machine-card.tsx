import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Cog } from "lucide-react";
import { ConditionBadge, formatINR } from "./badges";
import { ZoneBadge } from "@/components/badges";
import { SpecPlate, machineSpecsToSpecRows } from "@/components/spec-plate";
import { cn } from "@/lib/utils";

export interface MachineCardData {
  id: string;
  slug: string;
  title: string;
  machine_type?: string | null;
  brand: string | null;
  model: string | null;
  manufacture_year?: number | null;
  condition: string;
  asking_price: number | null;
  price_type: string | null;
  quantity_available?: number | null;
  specifications?: Record<string, unknown> | null;
  zone: string | null;
  primary_photo?: string | null;
}

export function MachineCard({ m, layout = "grid" }: { m: MachineCardData; layout?: "grid" | "list" }) {
  const specRows = machineSpecsToSpecRows({
    machine_type: m.machine_type,
    brand: m.brand,
    model: m.model,
    manufacture_year: m.manufacture_year,
    quantity_available: m.quantity_available,
    specifications: m.specifications,
  });

  return (
    <Card
      className={cn(
        "group flex overflow-hidden",
        layout === "list" ? "flex-col sm:flex-row" : "flex-col h-full",
      )}
    >
      <Link
        to="/machines/$slug"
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
              <Cog className="h-10 w-10" strokeWidth={1.75} aria-hidden="true" />
              <span className="text-[13px] font-medium">{m.machine_type || "Industrial machine"}</span>
            </div>
          )}
          <div className="absolute left-2.5 top-2.5">
            <ConditionBadge condition={m.condition} />
          </div>
        </div>
        <CardContent className="flex flex-1 flex-col gap-2.5 p-4 min-w-0">
          <h3 className="font-display text-base font-semibold leading-snug text-ink line-clamp-2">{m.title}</h3>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-lg font-bold text-primary tabular-nums">
              {m.price_type === "on_request" || !m.asking_price ? "Ask for price" : formatINR(m.asking_price)}
            </div>
            <ZoneBadge zone={m.zone} />
          </div>
          {specRows.length > 0 && <SpecPlate rows={specRows} maxRows={2} />}
        </CardContent>
      </Link>
      <div
        className={cn(
          "border-t border-border p-3 shrink-0",
          layout === "list" && "sm:flex sm:w-40 sm:items-center sm:border-t-0 sm:border-l",
        )}
      >
        <Button asChild size="touch" className="w-full" variant="outline">
          <Link to="/machines/$slug" params={{ slug: m.slug }}>
            View details
          </Link>
        </Button>
      </div>
    </Card>
  );
}
