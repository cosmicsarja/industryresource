import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FeaturedBadge, VerifiedBadge, ZoneBadge, StarRating } from "@/components/badges";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { CategoryIcon } from "@/components/category-icon";
import { SpecPlate, vendorMachinesToSpecRows } from "@/components/spec-plate";
import { cn } from "@/lib/utils";

export interface VendorCardData {
  id: string;
  slug: string;
  business_name: string;
  description: string | null;
  zone: string | null;
  city?: string | null;
  subscription_plan: string;
  is_verified: boolean;
  is_featured?: boolean;
  rating_avg: number;
  rating_count: number;
  phone: string;
  whatsapp: string | null;
  machine_list?: unknown;
  employee_count?: string | null;
  category?: { name: string; slug?: string } | null;
  primary_photo?: string | null;
}

export function VendorCard({
  v,
  layout = "grid",
  className,
}: {
  v: VendorCardData;
  layout?: "grid" | "list";
  className?: string;
}) {
  const specRows = vendorMachinesToSpecRows(v.machine_list);
  const showFeatured = Boolean(v.is_featured || v.subscription_plan === "premium" || v.subscription_plan === "gold");

  const media = (
    <div
      className={cn(
        "relative overflow-hidden bg-muted shrink-0",
        layout === "list" ? "w-full sm:w-56 aspect-[16/10] sm:aspect-auto sm:min-h-[160px]" : "aspect-[16/10]",
      )}
    >
      {v.primary_photo ? (
        <img
          src={v.primary_photo}
          alt={v.business_name}
          width={480}
          height={300}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-muted text-muted-text">
          <CategoryIcon slug={v.category?.slug ?? v.category?.name} className="h-10 w-10 text-muted-text" />
          <span className="text-[13px] font-medium">{v.category?.name ?? "Industrial workshop"}</span>
        </div>
      )}
      {(v.is_verified || showFeatured) && (
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {v.is_verified && <VerifiedBadge />}
          {showFeatured && <FeaturedBadge />}
        </div>
      )}
    </div>
  );

  return (
    <Card
      className={cn(
        "flex overflow-hidden border-border bg-surface hover:border-primary",
        layout === "list" ? "flex-col sm:flex-row" : "flex-col h-full",
        className,
      )}
    >
      <Link
        to="/vendor/$slug"
        params={{ slug: v.slug }}
        className={cn("flex min-w-0 flex-1", layout === "list" ? "flex-col sm:flex-row" : "flex-col")}
      >
        {media}
        <CardContent className="flex flex-1 flex-col gap-3 p-4 min-w-0">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-display text-lg font-semibold leading-snug text-ink line-clamp-1">
                {v.business_name}
              </h3>
              <StarRating value={Number(v.rating_avg) || 0} count={v.rating_count} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {v.category?.name && (
                <span className="text-[13px] font-medium text-muted-text">{v.category.name}</span>
              )}
              <ZoneBadge zone={v.zone} />
            </div>
          </div>

          {specRows.length > 0 ? (
            <SpecPlate rows={specRows} maxRows={layout === "list" ? 3 : 2} />
          ) : v.description ? (
            <p className="line-clamp-2 text-sm text-muted-text">{v.description}</p>
          ) : null}
        </CardContent>
      </Link>

      <div
        className={cn(
          "flex items-center gap-2 border-t border-border p-3 bg-surface shrink-0",
          layout === "list" && "sm:flex-col sm:justify-center sm:w-44 sm:border-t-0 sm:border-l",
        )}
      >
        <WhatsAppButton
          phone={v.whatsapp || v.phone}
          vendorId={v.id}
          vendorName={v.business_name}
          pageContext={v.zone ? `${v.category?.name ?? "Workshop"} in ${v.zone}` : v.category?.name ?? "Workshop profile"}
          label="WhatsApp"
          size="touch"
          className="flex-1 sm:w-full"
        />
        <Button asChild size="touch" variant="outline" className="flex-1 sm:w-full">
          <Link to="/vendor/$slug" params={{ slug: v.slug }}>
            View profile
          </Link>
        </Button>
      </div>
    </Card>
  );
}
