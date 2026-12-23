import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ActiveFilterChips, MobileFilterSheet, ViewToggle, type FilterChip } from "@/components/filter-controls";
import { PaginationBar } from "@/components/pagination-bar";
import { EmptyState, ErrorState, ProductCardSkeleton } from "@/components/feedback-states";
import { compatibleSupabase } from "@/integrations/supabase/client-compat";
import { useAuth } from "@/lib/use-auth";
import { useCategories, ZONES } from "@/lib/marketplace";
import {
  Search,
  Phone,
  MapPin,
  Clock,
  Tag,
  ShoppingBag,
  Megaphone,
  Wrench,
  Plus,
  MessageCircle,
  Package,
  AlertCircle,
} from "lucide-react";

const PAGE_SIZE = 12;
const SITE_URL = "https://www.industryresource.in";

/**
 * Enable after applying supabase/migrations/20260701120000_olx_indiamart_features.sql
 * so live DB requests don't trigger 404 console errors for the unapplied classified_listings table.
 */
const ENABLE_CLASSIFIEDS_TABLE = false;

const searchSchema = z.object({
  q: z.string().optional(),
  type: z.string().optional(),
  zone: z.string().optional(),
  category: z.string().optional(),
  view: z.enum(["grid", "list"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export const Route = createFileRoute("/listings")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Industrial Classifieds in Belagavi | IndustryResource" },
      {
        name: "description",
        content: "Browse job work offers, items for sale, materials wanted, and workshop announcements in Belagavi.",
      },
      { property: "og:title", content: "Industrial Classifieds | IndustryResource" },
      { property: "og:url", content: `${SITE_URL}/listings` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/listings` }],
  }),
  component: ListingsPage,
});

const LISTING_TYPES = [
  { value: "job_work", label: "Job work", icon: Wrench, cls: "border-primary/25 bg-primary/10 text-primary" },
  { value: "for_sale", label: "For sale", icon: ShoppingBag, cls: "border-success/25 bg-success-bg text-success" },
  { value: "wanted", label: "Wanted", icon: Package, cls: "border-premium/25 bg-premium-bg text-premium" },
  { value: "announcement", label: "Announcement", icon: Megaphone, cls: "border-border bg-secondary text-ink" },
];

function getTypeConfig(type: string) {
  return LISTING_TYPES.find((t) => t.value === type) ?? LISTING_TYPES[0];
}

function formatPrice(listing: { price_type: string; price: number | null; price_unit: string | null }) {
  if (listing.price_type === "contact" || !listing.price) return "Ask for price";
  if (listing.price_type === "free") return "Free";
  const formatted = "₹" + Number(listing.price).toLocaleString("en-IN");
  if (listing.price_type === "negotiable") return `${formatted} (negotiable)`;
  return listing.price_unit ? `${formatted} / ${listing.price_unit}` : formatted;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function ListingsPage() {
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();
  const [qInput, setQInput] = useState(sp.q ?? "");

  useEffect(() => {
    setQInput(sp.q ?? "");
  }, [sp.q]);

  const page = sp.page ?? 1;
  const view = sp.view ?? "grid";

  const setFilter = (patch: Record<string, unknown>, resetPage = true) =>
    navigate({
      search: (prev: Record<string, unknown>) => ({
        ...prev,
        ...patch,
        ...(resetPage ? { page: undefined } : {}),
      }) as never,
    });

  const resetAll = () => navigate({ search: {} as never });

  const { data: categories = [] } = useCategories();
  const categoryId = categories.find((c) => c.slug === sp.category)?.id;

  const {
    data: result,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    enabled: ENABLE_CLASSIFIEDS_TABLE,
    queryKey: ["classified-listings", sp, categoryId, page],
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let qb = compatibleSupabase
        .from("classified_listings")
        .select(
          `id, listing_type, title, description, zone, price_type, price, price_unit,
           photo_urls, contact_phone, contact_name, is_urgent, tags, created_at, expires_at,
           vendor:vendors(id, business_name, slug, zone, phone, whatsapp),
           category:categories(name)`,
          { count: "exact" },
        )
        .eq("is_active", true)
        .gt("expires_at", new Date().toISOString());

      if (sp.q?.trim()) qb = qb.ilike("title", `%${sp.q.trim()}%`);
      if (sp.type) qb = qb.eq("listing_type", sp.type);
      if (sp.zone) qb = qb.eq("zone", sp.zone);
      if (categoryId) qb = qb.eq("category_id", categoryId);

      qb = qb.order("is_urgent", { ascending: false }).order("created_at", { ascending: false });
      const { data, error, count } = await qb.range(from, to);
      if (error) throw error;
      return { rows: (data ?? []) as Record<string, unknown>[], total: count ?? 0 };
    },
  });

  const listings = result?.rows ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const chips: FilterChip[] = [];
  if (sp.q) chips.push({ key: "q", label: `Search: "${sp.q}"`, onRemove: () => setFilter({ q: undefined }) });
  if (sp.type) chips.push({ key: "type", label: getTypeConfig(sp.type).label, onRemove: () => setFilter({ type: undefined }) });
  if (sp.zone) chips.push({ key: "zone", label: sp.zone, onRemove: () => setFilter({ zone: undefined }) });
  if (sp.category) {
    const label = categories.find((c) => c.slug === sp.category)?.name ?? sp.category;
    chips.push({ key: "category", label, onRemove: () => setFilter({ category: undefined }) });
  }

  const filterForm = (
    <div className="space-y-4">
      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Listing type</Label>
        <Select value={sp.type ?? "all"} onValueChange={(v) => setFilter({ type: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {LISTING_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Zone</Label>
        <Select value={sp.zone ?? "all"} onValueChange={(v) => setFilter({ zone: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All zones</SelectItem>
            {ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Category</Label>
        <Select value={sp.category ?? "all"} onValueChange={(v) => setFilter({ category: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {chips.length > 0 && (
        <Button variant="outline" size="touch" className="w-full" onClick={resetAll}>
          Reset filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />

      <div className="border-b border-primary-hover bg-primary py-7 text-primary-foreground">
        <div className="ir-container">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Classifieds" }]} className="mb-2 [&_a]:text-footer-foreground [&_span]:text-primary-foreground [&_svg]:text-footer-foreground" />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[24px] font-bold text-primary-foreground md:text-[32px]">
                Industrial classifieds
              </h1>
              <p className="mt-1 text-sm text-footer-foreground">
                Job work offers, surplus stock, materials wanted, and workshop announcements.
              </p>
            </div>
            {user && ENABLE_CLASSIFIEDS_TABLE && (
              <Button asChild size="touch" variant="outline" className="border-white bg-surface text-primary hover:bg-page">
                <Link to="/listings/new">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Post a listing
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="ir-container flex flex-1 gap-6 py-6">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-[164px] rounded-[6px] border border-border bg-surface p-4">
            <h2 className="mb-4 border-b border-border pb-2 font-display text-base font-bold text-primary">Filters</h2>
            {filterForm}
          </div>
        </aside>

        <main id="main-content" className="min-w-0 flex-1 space-y-4">
          {ENABLE_CLASSIFIEDS_TABLE && (
            <>
              <div className="flex flex-col gap-2 rounded-[6px] border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-center">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setFilter({ q: qInput.trim() || undefined });
                  }}
                  className="flex flex-1 gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" aria-hidden="true" />
                    <Input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Search classifieds..." className="pl-9" />
                  </div>
                  <Button type="submit" size="touch">Search</Button>
                </form>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <MobileFilterSheet activeCount={chips.length} resultCount={total} onReset={resetAll}>
                    {filterForm}
                  </MobileFilterSheet>
                  <ViewToggle view={view} onChange={(next) => setFilter({ view: next }, false)} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-text tabular-nums">
                  {isLoading ? "Loading..." : `${total} listing${total === 1 ? "" : "s"} found`}
                </p>
                <ActiveFilterChips chips={chips} onResetAll={resetAll} />
              </div>
            </>
          )}

          {!ENABLE_CLASSIFIEDS_TABLE ? (
            <EmptyState
              icon={Tag}
              title="Classifieds board is coming online soon"
              description="In the meantime, browse industrial workshops directly, check machines and materials, or post your job requirement."
              primaryAction={{ label: "Browse workshops", to: "/browse", variant: "default" }}
              secondaryAction={{ label: "Post a requirement", to: "/post-requirement", variant: "action" }}
            />
          ) : isLoading ? (
            <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
              {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : isError ? (
            <ErrorState title="Couldn't load classifieds" onRetry={() => refetch()} />
          ) : listings.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title={chips.length > 0 ? "No classifieds match your filters" : "No classified listings yet"}
              primaryAction={
                chips.length > 0
                  ? { label: "Reset filters", onClick: resetAll, variant: "outline" }
                  : { label: "Post a requirement", to: "/post-requirement", variant: "action" }
              }
            />
          ) : (
            <>
              <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
                {listings.map((listing) => (
                  <ListingCard key={String(listing.id)} listing={listing} layout={view} />
                ))}
              </div>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={total}
                pageSize={PAGE_SIZE}
                onPageChange={(next) => {
                  setFilter({ page: next > 1 ? next : undefined }, false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </>
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}

function ListingCard({ listing, layout }: { listing: Record<string, unknown>; layout: "grid" | "list" }) {
  const typeConfig = getTypeConfig(String(listing.listing_type ?? "job_work"));
  const Icon = typeConfig.icon;
  const vendor = listing.vendor as { business_name?: string; phone?: string; whatsapp?: string } | null;
  const photos = (listing.photo_urls as string[] | null) ?? [];
  const photo = photos[0];
  const phone = String(listing.contact_phone ?? vendor?.phone ?? "");
  const waDigits = String(listing.contact_phone ?? vendor?.whatsapp ?? vendor?.phone ?? "").replace(/\D/g, "").slice(-10);

  return (
    <article
      className={`flex overflow-hidden rounded-[6px] border border-border bg-surface transition-colors hover:border-primary ${
        layout === "list" ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      <Link
        to="/listings/$id"
        params={{ id: String(listing.id) }}
        className={`flex flex-1 min-w-0 ${layout === "list" ? "flex-col sm:flex-row" : "flex-col"}`}
      >
        <div
          className={`relative overflow-hidden bg-muted shrink-0 ${
            layout === "list" ? "w-full sm:w-52 aspect-[16/10] sm:aspect-auto" : "aspect-[16/10]"
          }`}
        >
          {photo ? (
            <img src={photo} alt={String(listing.title)} className="h-full w-full object-cover" loading="lazy" width={480} height={300} />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-text">
              <Icon className="h-10 w-10" strokeWidth={1.75} aria-hidden="true" />
            </div>
          )}
          <span className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[13px] font-semibold ${typeConfig.cls}`}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {typeConfig.label}
          </span>
          {Boolean(listing.is_urgent) && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-[4px] border border-danger/30 bg-danger-bg px-2 py-0.5 text-[13px] font-semibold text-danger">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Urgent
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4 min-w-0">
          <h3 className="font-display text-base font-semibold text-ink line-clamp-2">{String(listing.title)}</h3>
          <p className="line-clamp-2 text-[13px] text-muted-text">{String(listing.description ?? "")}</p>
          <p className="font-display text-lg font-bold text-primary tabular-nums">
            {formatPrice({
              price_type: String(listing.price_type ?? "contact"),
              price: listing.price !== null ? Number(listing.price) : null,
              price_unit: listing.price_unit ? String(listing.price_unit) : null,
            })}
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-[13px] text-muted-text">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {String(listing.zone || "Belagavi")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {timeAgo(String(listing.created_at))}
            </span>
          </div>
        </div>
      </Link>

      <div className={`grid grid-cols-2 gap-2 border-t border-border p-3 shrink-0 ${layout === "list" ? "sm:grid-cols-1 sm:w-40 sm:border-t-0 sm:border-l sm:content-center" : ""}`}>
        {phone && (
          <Button asChild variant="outline" size="touch">
            <a href={`tel:${phone}`}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              Call
            </a>
          </Button>
        )}
        {waDigits && (
          <Button asChild variant="whatsapp" size="touch">
            <a
              href={`https://wa.me/91${waDigits}?text=${encodeURIComponent(`Hi, I saw your listing "${String(listing.title)}" on IndustryResource.`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp
            </a>
          </Button>
        )}
      </div>
    </article>
  );
}
