import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { VendorCard, type VendorCardData } from "@/components/vendor-card";
import { ActiveFilterChips, MobileFilterSheet, ViewToggle, type FilterChip } from "@/components/filter-controls";
import { PaginationBar } from "@/components/pagination-bar";
import { EmptyState, ErrorState, VendorCardSkeleton } from "@/components/feedback-states";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { compatibleSupabase } from "@/integrations/supabase/client-compat";
import { CITY_ZONES, CITIES } from "@/lib/marketplace";
import { MACHINE_CAPABILITY_OPTIONS } from "@/lib/matching";
import { Search, Factory } from "lucide-react";

const PAGE_SIZE = 12;
const SITE_URL = "https://www.industryresource.in";
const PLANS = ["free", "standard", "premium", "gold"] as const;

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  machine: z.string().optional(),
  city: z.string().optional(),
  zone: z.string().optional(),
  plan: z.string().optional(),
  verified: z.coerce.boolean().optional(),
  sort: z.enum(["rating", "newest", "name"]).optional(),
  view: z.enum(["grid", "list"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export const Route = createFileRoute("/browse")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Browse Industrial Workshops in Belagavi | IndustryResource" },
      {
        name: "description",
        content:
          "Browse industrial workshops in Belagavi by category, zone, and machine capabilities. Direct WhatsApp connect.",
      },
      { property: "og:title", content: "Browse Industrial Workshops in Belagavi | IndustryResource" },
      { property: "og:url", content: `${SITE_URL}/browse` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/browse` }],
  }),
  component: BrowsePage,
});

function BrowsePage() {
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t, lang } = useLanguage();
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

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("categories")
        .select("id,name,name_kn,slug,icon")
        .eq("is_active", true)
        .order("sort_order");
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const selectedCategory = useMemo(
    () => categories.find((c) => c.slug === sp.category),
    [categories, sp.category],
  );

  const {
    data: result,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["vendors", sp, selectedCategory?.id, page],
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let qb = supabase
        .from("vendors")
        .select(
          "id,slug,business_name,description,zone,subscription_plan,is_verified,is_featured,rating_avg,rating_count,phone,whatsapp,machine_list,category:categories(name,slug)",
          { count: "exact" },
        )
        .eq("is_active", true);

      if (sp.q?.trim()) {
        const term = sp.q.trim().replace(/[,%()]/g, "");
        qb = qb.or(`business_name.ilike.%${term}%,description.ilike.%${term}%`);
      }
      if (selectedCategory?.id) qb = qb.eq("category_id", selectedCategory.id);
      if (sp.city && sp.city !== "Belagavi") qb = qb.filter("city", "eq", sp.city);
      if (sp.zone) qb = qb.eq("zone", sp.zone as never);
      if (sp.plan) qb = qb.eq("subscription_plan", sp.plan as never);
      if (sp.verified) qb = qb.eq("is_verified", true);

      if (sp.sort === "newest") {
        qb = qb.order("created_at", { ascending: false });
      } else if (sp.sort === "name") {
        qb = qb.order("business_name", { ascending: true });
      } else {
        qb = qb
          .order("is_featured", { ascending: false })
          .order("rating_avg", { ascending: false })
          .order("business_name", { ascending: true });
      }

      if (sp.machine) {
        // Server-side GIN-indexed RPC (live via scripts/phase7_marketplace_features.sql)
        const { data, error } = await compatibleSupabase.rpc("search_vendors_by_capability", {
          capability_query: sp.machine,
          filter_category: selectedCategory?.id ?? null,
          filter_zone: sp.zone ?? null,
          min_machine_qty: null,
        });
        if (error) throw error;
        const catMap = new Map(categories.map((c) => [c.id, { name: c.name, slug: c.slug }]));
        let matched = (data ?? []).map((v) => ({
          ...v,
          category: v.category_id ? catMap.get(v.category_id) ?? null : null,
        })) as unknown as VendorCardData[];
        if (sp.q?.trim()) {
          const term = sp.q.trim().toLowerCase();
          matched = matched.filter(
            (v) =>
              v.business_name.toLowerCase().includes(term) ||
              (v.description ?? "").toLowerCase().includes(term),
          );
        }
        if (sp.plan) matched = matched.filter((v) => v.subscription_plan === sp.plan);
        if (sp.verified) matched = matched.filter((v) => v.is_verified);
        if (sp.sort === "name") {
          matched.sort((a, b) => a.business_name.localeCompare(b.business_name));
        }
        return {
          rows: matched.slice(from, to + 1),
          total: matched.length,
        };
      }

      const { data, error, count } = await qb.range(from, to);
      if (error) throw error;
      return {
        rows: (data ?? []) as unknown as VendorCardData[],
        total: count ?? 0,
      };
    },
  });

  const vendors = result?.rows ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const vendorIds = vendors.map((v) => v.id);
  const { data: primaryPhotos = {} } = useQuery({
    queryKey: ["vendor-primary-photos", vendorIds],
    enabled: vendorIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("vendor_photos")
        .select("vendor_id,photo_url,is_primary,sort_order")
        .in("vendor_id", vendorIds)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      const map: Record<string, string> = {};
      for (const p of data ?? []) {
        if (!map[p.vendor_id] || p.is_primary) map[p.vendor_id] = p.photo_url;
      }
      return map;
    },
  });

  const zonesForCity = sp.city
    ? CITY_ZONES[sp.city] ?? []
    : [...new Set(Object.values(CITY_ZONES).flat())];

  const chips: FilterChip[] = [];
  if (sp.q) chips.push({ key: "q", label: `Search: "${sp.q}"`, onRemove: () => setFilter({ q: undefined }) });
  if (sp.category) {
    chips.push({
      key: "category",
      label: selectedCategory ? (lang === "kn" && selectedCategory.name_kn ? selectedCategory.name_kn : selectedCategory.name) : sp.category,
      onRemove: () => setFilter({ category: undefined }),
    });
  }
  if (sp.machine) {
    const label = MACHINE_CAPABILITY_OPTIONS.find((m) => m.value === sp.machine)?.label ?? sp.machine;
    chips.push({ key: "machine", label: `Machine: ${label}`, onRemove: () => setFilter({ machine: undefined }) });
  }
  if (sp.city) chips.push({ key: "city", label: sp.city, onRemove: () => setFilter({ city: undefined, zone: undefined }) });
  if (sp.zone) chips.push({ key: "zone", label: sp.zone, onRemove: () => setFilter({ zone: undefined }) });
  if (sp.plan) chips.push({ key: "plan", label: `Plan: ${sp.plan}`, onRemove: () => setFilter({ plan: undefined }) });
  if (sp.verified) chips.push({ key: "verified", label: "Verified only", onRemove: () => setFilter({ verified: undefined }) });

  const filterForm = (
    <div className="space-y-5">
      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">{t("category")}</Label>
        <Select value={sp.category ?? "all"} onValueChange={(v) => setFilter({ category: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allCategories")}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.slug}>
                {lang === "kn" && c.name_kn ? c.name_kn : c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Machine capability</Label>
        <Select value={sp.machine ?? "all"} onValueChange={(v) => setFilter({ machine: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All machines</SelectItem>
            {MACHINE_CAPABILITY_OPTIONS.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">{t("city")}</Label>
        <Select value={sp.city ?? "all"} onValueChange={(v) => setFilter({ city: v === "all" ? undefined : v, zone: undefined })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allCities")}</SelectItem>
            {CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">{t("zone")}</Label>
        <Select value={sp.zone ?? "all"} onValueChange={(v) => setFilter({ zone: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allZones")}</SelectItem>
            {zonesForCity.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">{t("plan")}</Label>
        <Select value={sp.plan ?? "all"} onValueChange={(v) => setFilter({ plan: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All plans</SelectItem>
            {PLANS.map((p) => (
              <SelectItem key={p} value={p} className="capitalize">
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2.5 rounded-[4px] border border-border bg-page px-3 py-2.5">
        <Checkbox
          id="browse-verified"
          checked={!!sp.verified}
          onCheckedChange={(v) => setFilter({ verified: v ? true : undefined })}
        />
        <Label htmlFor="browse-verified" className="text-sm font-medium text-ink cursor-pointer">
          Verified workshops only
        </Label>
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

      <div className="border-b border-[#D8D1C9] bg-[linear-gradient(130deg,#EBE6E0_0%,#F4F1ED_52%,#E8E2DC_100%)]">
        <div className="ir-container py-6">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Workshops" }]} />
          <h1 className="mt-2 font-display text-[24px] font-bold text-ink md:text-[28px]">
            Browse industrial workshops
          </h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilter({ q: qInput.trim() || undefined });
            }}
            className="mt-3 flex flex-col gap-2 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" aria-hidden="true" />
              <Input
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="Search by workshop name, CNC, lathe, hydraulic..."
                className="pl-9"
                aria-label="Search workshops"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="touch" className="flex-1 sm:flex-none">Search</Button>
              <MobileFilterSheet
                activeCount={chips.length}
                resultCount={total}
                onReset={resetAll}
              >
                {filterForm}
              </MobileFilterSheet>
            </div>
          </form>
        </div>
      </div>

      <div className="ir-container flex flex-1 gap-6 py-6">
        {/* Desktop left filter sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="ir-3d-surface-static sticky top-[164px] rounded-[10px] p-4">
            <h2 className="mb-4 border-b border-border pb-2 font-display text-base font-bold text-ink">
              Filters
            </h2>
            {filterForm}
          </div>
        </aside>

        {/* Results */}
        <main id="main-content" className="min-w-0 flex-1 space-y-4">
          <div className="flex flex-col gap-2.5 rounded-[6px] border border-border bg-surface px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <p className="text-sm font-medium text-ink tabular-nums">
              {isLoading ? "Loading workshops..." : `${total} workshop${total === 1 ? "" : "s"} found`}
            </p>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Label htmlFor="browse-sort" className="sr-only">Sort by</Label>
              <Select value={sp.sort ?? "rating"} onValueChange={(v) => setFilter({ sort: v }, true)}>
                <SelectTrigger id="browse-sort" className="flex-1 sm:w-40 sm:flex-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">{t("bestMatch")}</SelectItem>
                  <SelectItem value="newest">{t("newest")}</SelectItem>
                  <SelectItem value="name">Name (A–Z)</SelectItem>
                </SelectContent>
              </Select>
              <ViewToggle view={view} onChange={(next) => setFilter({ view: next }, false)} />
            </div>
          </div>

          <ActiveFilterChips chips={chips} onResetAll={resetAll} />

          {isLoading ? (
            <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
              {Array.from({ length: 6 }).map((_, i) => (
                <VendorCardSkeleton key={i} />
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              title="Couldn't load workshops"
              description="Please check your connection and try again."
              onRetry={() => refetch()}
            />
          ) : vendors.length === 0 ? (
            <EmptyState
              icon={Factory}
              title="No matching workshops found"
              description="Try removing a filter or post a requirement so workshops can contact you."
              primaryAction={{ label: "Reset filters", onClick: resetAll, variant: "outline" }}
              secondaryAction={{ label: "Post a requirement", to: "/post-requirement", variant: "action" }}
            />
          ) : (
            <>
              <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
                {vendors.map((v) => (
                  <VendorCard
                    key={v.id}
                    v={{ ...v, primary_photo: primaryPhotos[v.id] ?? null }}
                    layout={view}
                  />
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
