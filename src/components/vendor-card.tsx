import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FeaturedBadge, VerifiedBadge, ZoneBadge, StarRating } from "@/components/badges";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getCategoryArtwork } from "@/lib/category-artwork";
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
  const artwork = getCategoryArtwork({
    categorySlug: v.category?.slug,
    categoryName: v.category?.name,
    machineList: v.machine_list,
    description: v.description,
  });

  const media = (
    <div
      className={cn(
        "relative overflow-hidden bg-muted shrink-0 border-b border-border",
        layout === "list" ? "w-full sm:w-56 aspect-[16/10] sm:aspect-auto sm:min-h-[160px] sm:border-b-0 sm:border-r" : "aspect-[16/10]",
      )}
    >
      {v.primary_photo ? (
        <img
          src={v.primary_photo}
          alt={v.business_name}
          width={480}
          height={300}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <>
          <img
            src={artwork.src}
            alt={`${artwork.label} illustration`}
            width={480}
            height={300}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
          <span className="absolute bottom-2 right-2 rounded-[4px] border border-border bg-surface px-1.5 py-0.5 text-[11px] font-medium leading-tight text-muted-text">
            {artwork.label} illustration
          </span>
        </>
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
        "group flex overflow-hidden",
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
        <CardContent className="flex flex-1 flex-col gap-3 p-3.5 sm:p-4 min-w-0">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-display text-lg font-semibold leading-snug text-ink line-clamp-2 break-words">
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
          "grid grid-cols-2 items-center gap-2 border-t border-border bg-surface p-3 shrink-0",
          layout === "list" && "sm:flex sm:w-44 sm:flex-col sm:justify-center sm:border-t-0 sm:border-l",
        )}
      >
        <WhatsAppButton
          phone={v.whatsapp || v.phone}
          vendorId={v.id}
          vendorName={v.business_name}
          pageContext={v.zone ? `${v.category?.name ?? "Workshop"} in ${v.zone}` : v.category?.name ?? "Workshop profile"}
          label="WhatsApp"
          size="touch"
          className="w-full min-w-0 whitespace-nowrap"
        />
        <Button asChild size="touch" variant="outline" className="w-full min-w-0 whitespace-nowrap">
          <Link to="/vendor/$slug" params={{ slug: v.slug }}>
            View profile
          </Link>
        </Button>
      </div>
    </Card>
  );
}
