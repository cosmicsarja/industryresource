import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { VendorCard, type VendorCardData } from "@/components/vendor-card";
import { CategoryIcon } from "@/components/category-icon";
import { MachineCard, type MachineCardData } from "@/components/marketplace/machine-card";
import { MaterialCard, type MaterialCardData } from "@/components/marketplace/material-card";
import {
  RequirementMobileRow,
  RequirementTableRow,
  type RequirementRowData,
} from "@/components/requirement-row";
import { VendorCardSkeleton } from "@/components/feedback-states";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { CITY_ZONES, useMyVendor } from "@/lib/marketplace";
import { useAuth } from "@/lib/use-auth";
import { SmartSearchInput, saveRecentSearch } from "@/components/smart-search-bar";
import { cn } from "@/lib/utils";
import {
  Search,
  ArrowRight,
  MapPin,
  Check,
  ShieldCheck,
  MessageCircle,
  Languages,
  Wrench,
  FilePlus2,
  Factory,
  Cog,
  Layers,
  ClipboardList,
} from "lucide-react";

type SearchScope = "workshops" | "machines" | "materials" | "requirements";

const SEARCH_SCOPES: { id: SearchScope; label: string; placeholder: string; icon: typeof Factory }[] = [
  { id: "workshops", label: "Workshops", placeholder: "Search CNC, lathe, welding, workshop name...", icon: Factory },
  { id: "machines", label: "Machines", placeholder: "Search CNC lathe, VMC, press, brand...", icon: Cog },
  { id: "materials", label: "Materials", placeholder: "Search steel, bearings, EN8, spares...", icon: Layers },
  { id: "requirements", label: "Requirements", placeholder: "Search open job requests...", icon: ClipboardList },
];

const POPULAR_SEARCHES = [
  { label: "CNC machining", category: "cnc-machining" },
  { label: "Lathe works", category: "lathe-works" },
  { label: "Welding & fabrication", category: "welding-fabrication" },
  { label: "Hydraulic repair", category: "hydraulic-repair" },
  { label: "Steel cutting", category: "steel-cutting" },
  { label: "Motor rewinding", category: "motor-rewinding" },
];

const BELAGAVI_HUBS = (CITY_ZONES["Belagavi"] ?? []).filter((z) => z !== "Other");

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Find Industrial Workshops in Belagavi | IndustryResource" },
      {
        name: "description",
        content:
          "Search CNC machining, lathe, welding, fabrication and hydraulic repair workshops in Belagavi. Compare machines and contact vendors directly on WhatsApp.",
      },
      { property: "og:url", content: "https://www.industryresource.in/" },
      { property: "og:title", content: "Find Industrial Workshops in Belagavi | IndustryResource" },
    ],
    links: [{ rel: "canonical", href: "https://www.industryresource.in/" }],
  }),
  component: HomePage,
});

function HomePage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const { data: myVendor } = useMyVendor(user?.id);
  const navigate = useNavigate();

  const [scope, setScope] = useState<SearchScope>("workshops");
  const [keyword, setKeyword] = useState("");
  const [categorySlug, setCategorySlug] = useState("all");
  const [zone, setZone] = useState("all");

  // 1. Categories
  const { data: categories = [], isLoading: catsLoading } = useQuery({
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

  // 2. Active vendor counts by category & zone (real DB rows only)
  const { data: vendorIndex = [] } = useQuery({
    queryKey: ["home-vendor-counts"],
    queryFn: async () => {
      const { data } = await supabase
        .from("vendors")
        .select("category_id,zone")
        .eq("is_active", true);
      return data ?? [];
    },
    staleTime: 2 * 60 * 1000,
  });

  const { categoryCounts, zoneCounts } = useMemo(() => {
    const cMap: Record<string, number> = {};
    const zMap: Record<string, number> = {};
    for (const row of vendorIndex) {
      if (row.category_id) cMap[row.category_id] = (cMap[row.category_id] ?? 0) + 1;
      if (row.zone) zMap[row.zone] = (zMap[row.zone] ?? 0) + 1;
    }
    return { categoryCounts: cMap, zoneCounts: zMap };
  }, [vendorIndex]);

  // 3. Workshops (only rated vendors for "Top rated workshops"; fallback to real active workshops)
  const { data: workshops = [], isLoading: workshopsLoading } = useQuery({
    queryKey: ["featured-vendors"],
    queryFn: async () => {
      const { data } = await supabase
        .from("vendors")
        .select(
          "id,slug,business_name,description,zone,subscription_plan,is_verified,is_featured,rating_avg,rating_count,phone,whatsapp,machine_list,category:categories(name,slug)",
        )
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("rating_avg", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(6);
      return (data ?? []) as unknown as VendorCardData[];
    },
  });

  const ratedWorkshops = useMemo(
    () => workshops.filter((w) => Number(w.rating_count) > 0 && Number(w.rating_avg) > 0),
    [workshops],
  );

  const workshopIds = workshops.map((w) => w.id);
  const { data: workshopPhotos = {} } = useQuery({
    queryKey: ["featured-vendor-photos", workshopIds],
    enabled: workshopIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("vendor_photos")
        .select("vendor_id,photo_url,is_primary,sort_order")
        .in("vendor_id", workshopIds)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      const map: Record<string, string> = {};
      for (const p of data ?? []) {
        if (!map[p.vendor_id] || p.is_primary) map[p.vendor_id] = p.photo_url;
      }
      return map;
    },
  });

  // 4. Open requirements
  const { data: latestReqs = [] } = useQuery({
    queryKey: ["latest-requirements"],
    queryFn: async () => {
      const { data } = await supabase
        .from("requirements")
        .select("id,title,description,budget_range,quantity,zone_preference,is_urgent,created_at,category:categories(name)")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(6);
      return (data ?? []) as unknown as RequirementRowData[];
    },
  });

  // 5. Machines & materials (real active listings only)
  const { data: machines = [] } = useQuery({
    queryKey: ["home-machines"],
    queryFn: async () => {
      const { data } = await supabase
        .from("machine_listings")
        .select(
          "id,slug,title,machine_type,brand,model,manufacture_year,condition,asking_price,price_type,quantity_available,specifications,zone",
        )
        .eq("is_active", true)
        .eq("is_sold", false)
        .order("created_at", { ascending: false })
        .limit(3);
      return (data ?? []) as unknown as MachineCardData[];
    },
  });

  const { data: materials = [] } = useQuery({
    queryKey: ["home-materials"],
    queryFn: async () => {
      const { data } = await supabase
        .from("material_listings")
        .select(
          "id,slug,title,material_type,grade_or_spec,unit,price_per_unit,stock_quantity,is_in_stock,allow_online_payment,min_order_quantity,zone",
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(3);
      return (data ?? []) as unknown as MaterialCardData[];
    },
  });

  const machineIds = machines.map((m) => m.id);
  const { data: machinePhotos = {} } = useQuery({
    queryKey: ["home-machine-photos", machineIds],
    enabled: machineIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("machine_photos")
        .select("machine_id,photo_url,is_primary,sort_order")
        .in("machine_id", machineIds)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      const map: Record<string, string> = {};
      for (const p of data ?? []) {
        if (!map[p.machine_id] || p.is_primary) map[p.machine_id] = p.photo_url;
      }
      return map;
    },
  });

  const materialIds = materials.map((m) => m.id);
  const { data: materialPhotos = {} } = useQuery({
    queryKey: ["home-material-photos", materialIds],
    enabled: materialIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("material_photos")
        .select("material_id,photo_url,is_primary,sort_order")
        .in("material_id", materialIds)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      const map: Record<string, string> = {};
      for (const p of data ?? []) {
        if (!map[p.material_id] || p.is_primary) map[p.material_id] = p.photo_url;
      }
      return map;
    },
  });

  const hasRatings = ratedWorkshops.length > 0;
  const visibleWorkshops = hasRatings ? ratedWorkshops : workshops;
  const hasProducts = machines.length > 0 || materials.length > 0;

  const onSearch = (e?: React.FormEvent, explicitKeyword?: string) => {
    e?.preventDefault();
    const term = (explicitKeyword ?? keyword).trim();
    if (term) saveRecentSearch(term);
    const params: Record<string, string> = {};
    if (term) params.q = term;
    if (zone !== "all") params.zone = zone;
    if (scope === "workshops") {
      if (categorySlug !== "all") params.category = categorySlug;
      navigate({ to: "/browse", search: params as never });
    } else if (scope === "machines") {
      navigate({ to: "/machines", search: params as never });
    } else if (scope === "materials") {
      navigate({ to: "/materials", search: params as never });
    } else {
      navigate({ to: "/requirements", search: params as never });
    }
  };

  const activeScope = SEARCH_SCOPES.find((s) => s.id === scope) ?? SEARCH_SCOPES[0];

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />

      <main id="main-content" className="flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "IndustryResource",
              url: "https://www.industryresource.in/",
              potentialAction: {
                "@type": "SearchAction",
                target: "https://www.industryresource.in/browse?q={search_term_string}",
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
        {/* ─── 1. COMPACT SOLID SEARCH HERO ───────────────────────────────── */}
        <section className="border-b border-primary-hover bg-primary text-primary-foreground">
          <div className="ir-container py-6 md:py-8">
            <div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-center">
              <div>
                <h1 className="font-display text-[26px] font-bold leading-tight text-primary-foreground sm:text-[30px] md:text-[36px]">
                  Find industrial workshops in Belagavi
                </h1>
                <p className="mt-1.5 text-sm text-footer-foreground md:text-base">
                  Search by machine, category or zone. Contact vendors directly on WhatsApp.
                </p>
                {vendorIndex.length > 0 && (
                  <p className="mt-2 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium text-primary-foreground/90 tabular-nums">
                    <span>{vendorIndex.length} active workshops</span>
                    <span aria-hidden="true" className="text-white/40">•</span>
                    <span>{Object.keys(zoneCounts).length} industrial zones</span>
                    <span aria-hidden="true" className="text-white/40">•</span>
                    <span>{categories.length} categories</span>
                  </p>
                )}

                {/* Search scope tabs */}
                <div className="mt-4 grid grid-cols-2 gap-1 rounded-t-[6px] border border-b-0 border-white/20 bg-primary-hover p-1 sm:inline-flex sm:max-w-full sm:flex-wrap" role="tablist" aria-label="Search type">
                  {SEARCH_SCOPES.map((s) => {
                    const selected = scope === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setScope(s.id)}
                        className={cn(
                          "inline-flex min-h-[36px] items-center gap-1.5 rounded-[4px] px-3 text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap",
                          selected
                            ? "bg-surface text-primary"
                            : "text-footer-foreground hover:bg-white/10 hover:text-white",
                        )}
                      >
                        <s.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={onSearch}
                  className={cn(
                    "grid grid-cols-1 gap-2 rounded-b-[6px] rounded-tr-[6px] border border-primary-hover bg-surface p-2 text-ink sm:grid-cols-2",
                    scope === "workshops"
                      ? "lg:grid-cols-[1fr_1.5fr_1fr_auto]"
                      : "lg:grid-cols-[1.8fr_1fr_auto]",
                  )}
                  role="search"
                  aria-label="Hero marketplace search"
                >
                  {scope === "workshops" && (
                    <select
                      value={categorySlug}
                      onChange={(e) => setCategorySlug(e.target.value)}
                      aria-label="Category"
                      className="min-h-[46px] rounded-[4px] border border-input-border bg-page px-3 text-base font-medium text-ink focus:outline-none focus:ring-2 focus:ring-primary md:text-sm"
                    >
                      <option value="all">All categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {lang === "kn" && c.name_kn ? c.name_kn : c.name}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                    <SmartSearchInput
                      value={keyword}
                      onChange={setKeyword}
                      onSubmitKeyword={(term) => onSearch(undefined, term)}
                      categories={categories}
                      zones={BELAGAVI_HUBS}
                      scope={scope}
                      placeholder={activeScope.placeholder}
                      ariaLabel={activeScope.placeholder}
                      inputClassName="min-h-[46px] rounded-[4px] border border-input-border text-base md:text-sm focus:border-primary focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    aria-label="Zone"
                    className="min-h-[46px] rounded-[4px] border border-input-border bg-page px-3 text-base font-medium text-ink focus:outline-none focus:ring-2 focus:ring-primary md:text-sm"
                  >
                    <option value="all">All zones</option>
                    {BELAGAVI_HUBS.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>

                  <Button type="submit" size="lg" className="min-h-[46px] px-6">
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search
                  </Button>
                </form>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-footer-foreground">
                  <span className="font-medium text-primary-foreground">Popular:</span>
                  {POPULAR_SEARCHES.map((item) => (
                    <Link
                      key={item.category}
                      to="/browse"
                      search={{ category: item.category } as never}
                      className="underline decoration-white/40 underline-offset-2 hover:text-white hover:decoration-white"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Side panel: Post requirement */}
              <div className="rounded-[6px] border border-white/20 bg-primary-hover p-5">
                <h2 className="font-display text-lg font-semibold text-primary-foreground">
                  Can&apos;t find it?
                </h2>
                <p className="mt-1 text-sm text-footer-foreground">
                  Tell us your job, material or quantity and let relevant Belagavi workshops quote you directly.
                </p>
                <Button asChild variant="action" size="touch" className="mt-4 w-full">
                  <Link to="/post-requirement">
                    <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                    Post a requirement
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 2. CATEGORIES (dense grid with real counts) ────────────────── */}
        <section className="ir-container py-8 md:py-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[22px] font-bold text-primary">Categories</h2>
              <p className="text-sm text-muted-text">
                {categories.length > 0
                  ? `${categories.length} industrial categories across Belagavi`
                  : "Browse workshops by specialization"}
              </p>
            </div>
            <Link to="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-link hover:underline">
              All workshops <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {catsLoading ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-[6px] border border-border bg-surface" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-6">
              {categories.map((c) => {
                const count = categoryCounts[c.id] ?? 0;
                return (
                  <Link
                    key={c.id}
                    to="/browse"
                    search={{ category: c.slug } as never}
                    className="group flex min-h-[88px] flex-col justify-between gap-2 rounded-[6px] border border-border bg-surface p-3 transition-colors hover:border-primary hover:bg-page sm:min-h-[96px] sm:p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-[4px] border border-border bg-page text-primary group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                        <CategoryIcon slug={c.slug} className="h-5 w-5" />
                      </span>
                      <span className="text-[13px] font-semibold tabular-nums text-muted-text">
                        {count}
                      </span>
                    </div>
                    <div className="text-sm font-semibold leading-snug text-ink line-clamp-2">
                      {lang === "kn" && c.name_kn ? c.name_kn : c.name}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* ─── 3. TOP RATED (hidden if no ratings) / WORKSHOPS IN BELAGAVI ── */}
        <section className="border-y border-border bg-surface py-8 md:py-10">
          <div className="ir-container">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-[22px] font-bold text-primary">
                  {hasRatings ? "Top rated workshops" : "Workshops in Belagavi"}
                </h2>
                <p className="text-sm text-muted-text">
                  {hasRatings
                    ? "Highest rated by buyers after real enquiries"
                    : "Listed local workshops with machine capabilities and direct WhatsApp contact"}
                </p>
              </div>
              <Button asChild variant="outline" size="touch">
                <Link to="/browse">
                  View all workshops <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>

            {workshopsLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <VendorCardSkeleton key={i} />
                ))}
              </div>
            ) : visibleWorkshops.length === 0 ? (
              <div className="rounded-[6px] border border-dashed border-input-border bg-page p-8 text-center">
                <p className="text-sm font-medium text-ink">No workshops listed yet.</p>
                <Button asChild className="mt-3" size="touch">
                  <Link to="/register-vendor">List your business</Link>
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {visibleWorkshops.map((v) => (
                  <VendorCard key={v.id} v={{ ...v, primary_photo: workshopPhotos[v.id] ?? null }} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ─── 4. OPEN REQUIREMENTS ───────────────────────────────────────── */}
        <section className="ir-container py-8 md:py-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[22px] font-bold text-primary">Open requirements</h2>
              <p className="text-sm text-muted-text">Active job requests from industrial buyers</p>
            </div>
            <Link
              to="/requirements"
              className="inline-flex items-center gap-1 text-sm font-semibold text-link hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {latestReqs.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-4 rounded-[6px] border border-border bg-surface p-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">No open requirements right now</h3>
                <p className="mt-0.5 text-sm text-muted-text">
                  Post a CNC, lathe, welding or material need to collect direct quotes from workshops.
                </p>
              </div>
              <Button asChild variant="action" size="touch" className="w-full shrink-0 sm:w-auto">
                <Link to="/post-requirement">Post the first requirement</Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[6px] border border-border bg-surface">
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-page text-[13px] font-semibold text-muted-text">
                    <tr>
                      <th className="px-4 py-2.5">Requirement</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5">Zone</th>
                      <th className="px-4 py-2.5">Quantity / budget</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestReqs.map((r) => (
                      <RequirementTableRow key={r.id} r={r} />
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Mobile stacked rows */}
              <div className="md:hidden">
                {latestReqs.map((r) => (
                  <RequirementMobileRow key={r.id} r={r} />
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ─── 5. MACHINES AND MATERIALS ──────────────────────────────────── */}
        <section className="border-y border-border bg-surface py-8 md:py-10">
          <div className="ir-container">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-[22px] font-bold text-primary">Machines and materials</h2>
                <p className="text-sm text-muted-text">Buy and sell industrial machines, raw materials, and spares</p>
              </div>
              <div className="flex flex-wrap gap-3 text-sm font-semibold">
                <Link to="/machines" className="text-link hover:underline">Browse machines</Link>
                <Link to="/materials" className="text-link hover:underline">Browse materials</Link>
              </div>
            </div>

            {hasProducts ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {machines.map((m) => (
                  <MachineCard key={`machine-${m.id}`} m={{ ...m, primary_photo: machinePhotos[m.id] ?? null }} />
                ))}
                {materials.map((m) => (
                  <MaterialCard key={`material-${m.id}`} m={{ ...m, primary_photo: materialPhotos[m.id] ?? null }} />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col justify-between gap-4 rounded-[6px] border border-border bg-page p-5 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">Machines for sale</h3>
                    <p className="mt-0.5 text-sm text-muted-text">
                      Used or new CNC, lathe, press and welding machines listed directly by owners.
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button asChild variant="outline" size="touch">
                      <Link to="/machines/new">Sell machine</Link>
                    </Button>
                  </div>
                </div>
                <div className="flex flex-col justify-between gap-4 rounded-[6px] border border-border bg-page p-5 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-ink">Materials &amp; spares</h3>
                    <p className="mt-0.5 text-sm text-muted-text">
                      Raw metals, bearings, fittings and surplus stock from local suppliers.
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button asChild variant="outline" size="touch">
                      <Link to="/materials/new">Sell material</Link>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ─── 6. INDUSTRIAL HUBS (real counts) ───────────────────────────── */}
        <section className="ir-container py-8 md:py-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[22px] font-bold text-primary">Industrial hubs in Belagavi</h2>
              <p className="text-sm text-muted-text">Jump directly to workshops in your industrial area</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
            {BELAGAVI_HUBS.map((z) => {
              const count = zoneCounts[z] ?? 0;
              return (
                <Link
                  key={z}
                  to="/browse"
                  search={{ zone: z } as never}
                  className="flex min-h-[52px] items-center justify-between gap-2 rounded-[6px] border border-border bg-surface px-3 py-3 transition-colors hover:border-primary hover:bg-page sm:px-4"
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-ink sm:gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span className="truncate">{z}</span>
                  </span>
                  <span className="shrink-0 rounded-[4px] border border-border bg-page px-2 py-0.5 text-[13px] font-semibold tabular-nums text-muted-text">
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ─── 7. HOW IT WORKS ────────────────────────────────────────────── */}
        <section className="border-y border-border bg-surface py-8 md:py-10">
          <div className="ir-container">
            <h2 className="font-display text-[22px] font-bold text-primary">How it works</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {[
                {
                  n: "1",
                  title: "Search by work or machine",
                  desc: "Filter workshops by category, machine type or Belagavi industrial zone.",
                },
                {
                  n: "2",
                  title: "Check the spec plate",
                  desc: "Review listed machines, zone location and business details on every profile.",
                },
                {
                  n: "3",
                  title: "Connect on WhatsApp",
                  desc: "Call or message the workshop directly to discuss drawings, pricing and delivery.",
                },
              ].map((step) => (
                <div key={step.n} className="flex gap-3.5 rounded-[6px] border border-border bg-page p-4">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-[4px] bg-primary font-display text-lg font-bold text-primary-foreground tabular-nums">
                    {step.n}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-ink">{step.title}</h3>
                    <p className="mt-0.5 text-sm text-muted-text">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── 8. FOR SUPPLIERS (plan comparison table) ───────────────────── */}
        <section className="ir-container py-8 md:py-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[22px] font-bold text-primary">For suppliers</h2>
              <p className="text-sm text-muted-text">
                List your workshop and receive direct enquiries from buyers across Belagavi.
              </p>
            </div>
            {myVendor ? (
              <div className="flex flex-wrap gap-2">
                <Button asChild size="touch" variant="outline">
                  <Link to="/vendor/$slug" params={{ slug: myVendor.slug }}>
                    View {myVendor.business_name}
                  </Link>
                </Button>
                <Button asChild size="touch">
                  <Link to="/dashboard">Manage dashboard</Link>
                </Button>
              </div>
            ) : (
              <Button asChild size="touch">
                <Link to="/register-vendor">List your business</Link>
              </Button>
            )}
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-border bg-surface">
            <table className="w-full border-collapse text-left text-[13px] sm:text-sm">
              <thead className="border-b border-border bg-page">
                <tr>
                  <th className="px-3 py-3 font-display text-sm font-semibold text-ink sm:px-4 sm:text-base">Feature</th>
                  <th className="px-3 py-3 font-display text-sm font-semibold text-ink sm:px-4 sm:text-base">
                    Free <span className="block font-bold text-primary tabular-nums sm:ml-1 sm:inline">₹0</span>
                  </th>
                  <th className="border-l border-border bg-premium-bg/50 px-3 py-3 font-display text-sm font-semibold text-premium sm:px-4 sm:text-base">
                    Premium <span className="block font-bold tabular-nums sm:ml-1 sm:inline">₹4,000/yr</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[
                  { label: "Workshop listing", free: "Basic listing", premium: "Full profile" },
                  { label: "Photos", free: "3 photos", premium: "25 photos" },
                  { label: "WhatsApp button", free: true, premium: true },
                  { label: "Search ranking", free: "Standard", premium: "Priority ranking" },
                  { label: "Homepage feature", free: false, premium: true },
                  {
                    label: "Verification badge",
                    free: "Upon check",
                    premium: "Upon document check*",
                  },
                ].map((row) => (
                  <tr key={row.label}>
                    <th scope="row" className="px-3 py-2.5 font-medium text-ink sm:px-4 sm:py-3">
                      {row.label}
                    </th>
                    <td className="px-3 py-2.5 text-muted-text sm:px-4 sm:py-3">
                      {row.free === true ? (
                        <Check className="h-4 w-4 text-success" aria-label="Included" />
                      ) : row.free === false ? (
                        <span aria-label="Not included">—</span>
                      ) : (
                        row.free
                      )}
                    </td>
                    <td className="border-l border-border bg-premium-bg/20 px-3 py-2.5 font-medium text-ink sm:px-4 sm:py-3">
                      {row.premium === true ? (
                        <Check className="h-4 w-4 text-success" aria-label="Included" />
                      ) : (
                        row.premium
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[13px] text-muted-text">
            * Verified status is awarded only after checking business details — paying for Premium does not automatically mark a profile as verified.
          </p>
        </section>

        {/* ─── SLIM "WHY INDUSTRYRESOURCE" STRIP ──────────────────────────── */}
        <section className="border-t border-border bg-surface py-5">
          <div className="ir-container grid gap-4 text-sm text-muted-text sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-2.5">
              <Wrench className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Machine-level spec plates</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MessageCircle className="h-4 w-4 shrink-0 text-whatsapp" aria-hidden="true" />
              <span>Direct WhatsApp connect</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Zone-level Belagavi coverage</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Languages className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>English, ಕನ್ನಡ, हिंदी, मराठी</span>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
