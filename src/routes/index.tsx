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
        {/* ─── 1. PRECISION ARCHITECTURAL B2B HERO (0ms instant load) ──────── */}
        <section className="ir-3d-stage relative overflow-hidden border-b border-[#D5DCE6] bg-[linear-gradient(115deg,#E7EEF7_0%,#F5F7FA_46%,#F9EFE5_100%)] text-ink">
          {/* Ultra-light CAD blueprint grid pattern (pure CSS, zero image download, instant render) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(45,95,168,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(45,95,168,0.06)_1px,transparent_1px)] bg-[size:36px_36px]"
          />
          {/* Subtle architectural light framing matching left cobalt card & right warm CTA card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(45,95,168,0.14)_0%,transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-20 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(212,101,32,0.15)_0%,transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[24%] top-0 h-full w-px rotate-12 bg-[linear-gradient(to_bottom,transparent,rgba(45,95,168,0.10),transparent)]"
          />

          <div className="ir-container relative z-10 py-8 sm:py-10 md:py-12">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_288px] lg:items-center xl:grid-cols-[minmax(0,1fr)_316px]">
              <div className="min-w-0">
                {/* Headline block sits directly on the clean architectural CAD hero backdrop */}
                <div className="max-w-2xl">
                  <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#C7D7EE] bg-[#E8F0FC] px-3 py-0.5 text-[12px] font-semibold tracking-wide text-[#245091]">
                    <span>Belagavi&apos;s B2B Industrial Marketplace</span>
                  </div>
                  <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-[#111827] sm:text-[32px] md:text-[36px]">
                    Find industrial workshops in <span className="text-[#D46520]">Belagavi</span>
                  </h1>
                  <p className="mt-1.5 text-sm font-medium text-[#334155] md:text-base">
                    Search by machine, category or zone. Contact vendors directly on WhatsApp.
                  </p>
                  {vendorIndex.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px] font-semibold tabular-nums">
                      <span className="inline-flex items-center rounded-full border border-[#C4D6EE] bg-[#E9F1FC] px-2.5 py-0.5 text-[#245091]">
                        {vendorIndex.length} active workshops
                      </span>
                      <span className="inline-flex items-center rounded-full border border-[#BBDCCC] bg-[#E6F4EE] px-2.5 py-0.5 text-[#146548]">
                        {Object.keys(zoneCounts).length} industrial zones
                      </span>
                      <span className="inline-flex items-center rounded-full border border-[#EBCBB4] bg-[#FBF0E6] px-2.5 py-0.5 text-[#B45314]">
                        {categories.length} categories
                      </span>
                    </div>
                  )}
                </div>

                {/* Search scope tabs — clean 2×2 on mobile, single segmented row on tablet/laptop */}
                <div
                  className="mt-5 grid grid-cols-2 gap-1.5 rounded-t-[12px] border border-b-0 border-[#C6D2E0] bg-[#E8EEF5] p-1.5 sm:inline-flex sm:max-w-full sm:flex-nowrap sm:gap-1"
                  role="tablist"
                  aria-label="Search type"
                >
                  {SEARCH_SCOPES.map((s) => {
                    const selected = scope === s.id;
                    const activeClasses =
                      s.id === "workshops"
                        ? "border-[#A9C2E6] bg-[#FFFFFF] text-[#2D5FA8] shadow-[0_2px_0_#C2D4EC]"
                        : s.id === "machines"
                          ? "border-[#BBBDE0] bg-[#FFFFFF] text-[#4C4F8C] shadow-[0_2px_0_#CCCEE8]"
                          : s.id === "materials"
                            ? "border-[#DEC1A6] bg-[#FFFFFF] text-[#9E5B24] shadow-[0_2px_0_#E3CCB6]"
                            : "border-[#EAC0A4] bg-[#FFFFFF] text-[#D46520] shadow-[0_2px_0_#ECCBB4]";
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setScope(s.id)}
                        className={cn(
                          "inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap sm:min-h-[38px] sm:justify-start sm:px-3.5",
                          selected
                            ? activeClasses
                            : "border-transparent text-[#465363] hover:bg-white/75 hover:text-[#1E252D]",
                        )}
                      >
                        <s.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Responsive search dock:
                    - Mobile: Search wide on top, Category + Zone side-by-side, full-width Search CTA
                    - Laptop (1024px): Search wide on top, Category + Zone + CTA balanced on row 2
                    - Wide desktop (1280px+): Single spacious horizontal bar */}
                <form
                  onSubmit={onSearch}
                  className={cn(
                    "grid grid-cols-2 gap-2.5 rounded-b-[12px] border border-[#C6D2E0] bg-[#F7F9FC] p-3 text-ink shadow-[0_4px_0_-1px_#CED8E5,0_16px_32px_-12px_rgba(45,95,168,0.18)] sm:rounded-tr-[12px]",
                    scope === "workshops"
                      ? "xl:grid-cols-[minmax(0,2fr)_minmax(152px,0.95fr)_minmax(132px,0.8fr)_auto]"
                      : "xl:grid-cols-[minmax(0,2.2fr)_minmax(156px,0.9fr)_auto]",
                  )}
                  role="search"
                  aria-label="Hero marketplace search"
                >
                  <div className="order-1 col-span-2 min-w-0 xl:col-span-1">
                    <SmartSearchInput
                      value={keyword}
                      onChange={setKeyword}
                      onSubmitKeyword={(term) => onSearch(undefined, term)}
                      categories={categories}
                      zones={BELAGAVI_HUBS}
                      scope={scope}
                      placeholder={activeScope.placeholder}
                      ariaLabel={activeScope.placeholder}
                      inputClassName="min-h-[48px] rounded-[7px] border border-[#BFCBDD] bg-white text-base md:text-sm hover:border-[#2D5FA8] focus:border-[#2D5FA8] focus:ring-2 focus:ring-[#2D5FA8]/25 xl:min-h-[46px]"
                    />
                  </div>

                  {scope === "workshops" && (
                    <select
                      value={categorySlug}
                      onChange={(e) => setCategorySlug(e.target.value)}
                      aria-label="Category"
                      className="order-2 col-span-1 min-h-[46px] min-w-0 rounded-[7px] border border-[#BFCBDD] bg-white px-2.5 text-sm font-medium text-[#1E252D] transition-colors hover:border-[#2D5FA8] focus:border-[#2D5FA8] focus:outline-none focus:ring-2 focus:ring-[#2D5FA8]/25 sm:px-3"
                    >
                      <option value="all">All categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {lang === "kn" && c.name_kn ? c.name_kn : c.name}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    aria-label="Zone"
                    className={cn(
                      "min-h-[46px] min-w-0 rounded-[7px] border border-[#BFCBDD] bg-white px-2.5 text-sm font-medium text-[#1E252D] transition-colors hover:border-[#2D5FA8] focus:border-[#2D5FA8] focus:outline-none focus:ring-2 focus:ring-[#2D5FA8]/25 sm:px-3",
                      scope === "workshops"
                        ? "order-3 col-span-1"
                        : "order-2 col-span-2 sm:col-span-1 xl:col-span-1",
                    )}
                  >
                    <option value="all">All zones</option>
                    {BELAGAVI_HUBS.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>

                  <Button
                    type="submit"
                    size="lg"
                    className={cn(
                      "min-h-[48px] px-6 xl:min-h-[46px]",
                      scope === "workshops"
                        ? "order-4 col-span-2 xl:col-span-1"
                        : "order-3 col-span-2 sm:col-span-1 xl:col-span-1",
                    )}
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search
                  </Button>
                </form>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="rounded-full border border-[#243A57] bg-[#1F3552] px-3 py-1 font-bold text-white shadow-[0_2px_0_#142338]">
                    Popular:
                  </span>
                  {POPULAR_SEARCHES.map((item, idx) => {
                    const chipTone = [
                      "border-[#BDD2EE] bg-[#EDF3FC] text-[#245091] shadow-[0_2px_0_#C2D4EC] hover:border-[#2D5FA8] hover:bg-[#E1ECFA]",
                      "border-[#EBC8AE] bg-[#FDF2E8] text-[#B45314] shadow-[0_2px_0_#E6C5AC] hover:border-[#D46520] hover:bg-[#F9E6D6]",
                      "border-[#B9DCCB] bg-[#E8F5EE] text-[#146548] shadow-[0_2px_0_#BCDAC9] hover:border-[#197A58] hover:bg-[#D9EFE3]",
                      "border-[#B4D8DD] bg-[#E6F3F5] text-[#155D67] shadow-[0_2px_0_#B7D6DA] hover:border-[#1B717D] hover:bg-[#D8ECEF]",
                      "border-[#C8C9E8] bg-[#EEF0FA] text-[#3F4278] shadow-[0_2px_0_#CACCE5] hover:border-[#4C4F8C] hover:bg-[#E2E4F6]",
                      "border-[#E0C7B0] bg-[#F7EFE7] text-[#834B1D] shadow-[0_2px_0_#DDC6B0] hover:border-[#9E5B24] hover:bg-[#EFE2D5]",
                    ][idx % 6];
                    return (
                      <Link
                        key={item.category}
                        to="/browse"
                        search={{ category: item.category } as never}
                        className={cn(
                          "rounded-full border px-3 py-1 font-semibold transition-all hover:-translate-y-[1px]",
                          chipTone,
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Side panel: Post requirement (warm pearl-apricot 3D card matching orange CTA) */}
              <div className="ir-3d-panel-tilt rounded-[14px] border border-[#E5C6AC] bg-[linear-gradient(160deg,#FFFDF9_0%,#FBF0E4_62%,#F6E6D6_100%)] p-6 shadow-[0_5px_0_-1px_#DDBB9E,0_20px_38px_-12px_rgba(34,24,14,0.24)] transition-transform duration-200">
                <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-[10px] ir-3d-cube-orange">
                  <FilePlus2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg font-bold text-[#2B2018]">
                  Can&apos;t find it?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5C493A]">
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
            <div className="ir-3d-stage grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-6">
              {categories.map((c, idx) => {
                const count = categoryCounts[c.id] ?? 0;
                const iconTone = [
                  "ir-3d-cube-cobalt",
                  "ir-3d-cube-orange",
                  "ir-3d-cube-emerald",
                  "ir-3d-cube-teal",
                  "ir-3d-cube-indigo",
                  "ir-3d-cube-copper",
                ][idx % 6];
                return (
                  <Link
                    key={c.id}
                    to="/browse"
                    search={{ category: c.slug } as never}
                    className="ir-3d-card group flex min-h-[96px] flex-col justify-between gap-2.5 rounded-[12px] p-3.5 sm:min-h-[104px] sm:p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={cn("grid h-10 w-10 place-items-center rounded-[10px] transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3", iconTone)}>
                        <CategoryIcon slug={c.slug} className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-[#DBD3CA] bg-[#F2EDE7] px-2 py-0.5 text-[12px] font-bold tabular-nums text-[#524A43] shadow-[inset_0_1px_2px_rgba(34,29,25,0.08)]">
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
        <section className="border-y border-[#E2E6EB] bg-white py-8 md:py-11">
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
            <div className="ir-3d-surface-static overflow-hidden rounded-[10px]">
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
        <section className="border-y border-[#E2E6EB] bg-white py-8 md:py-11">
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
            {BELAGAVI_HUBS.map((z, idx) => {
              const count = zoneCounts[z] ?? 0;
              const pinTone = [
                "text-[#2D5FA8]",
                "text-[#D46520]",
                "text-[#197A58]",
                "text-[#1B717D]",
                "text-[#4C4F8C]",
                "text-[#9E5B24]",
              ][idx % 6];
              return (
                <Link
                  key={z}
                  to="/browse"
                  search={{ zone: z } as never}
                  className="ir-3d-card flex min-h-[54px] items-center justify-between gap-2 rounded-[10px] px-3 py-3 sm:px-4"
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-ink sm:gap-2">
                    <MapPin className={cn("h-4 w-4 shrink-0", pinTone)} strokeWidth={2} aria-hidden="true" />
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
        <section className="border-y border-[#E2E6EB] bg-white py-8 md:py-11">
          <div className="ir-container">
            <h2 className="font-display text-[22px] font-bold text-primary">How it works</h2>
            <div className="ir-3d-stage mt-4 grid gap-4 md:grid-cols-3">
              {[
                {
                  n: "1",
                  tone: "ir-3d-cube-cobalt",
                  title: "Search by work or machine",
                  desc: "Filter workshops by category, machine type or Belagavi industrial zone.",
                },
                {
                  n: "2",
                  tone: "ir-3d-cube-orange",
                  title: "Check the spec plate",
                  desc: "Review listed machines, zone location and business details on every profile.",
                },
                {
                  n: "3",
                  tone: "ir-3d-cube-emerald",
                  title: "Connect on WhatsApp",
                  desc: "Call or message the workshop directly to discuss drawings, pricing and delivery.",
                },
              ].map((step) => (
                <div key={step.n} className="ir-3d-card flex gap-3.5 rounded-[12px] p-5">
                  <div className={cn("ir-3d-step grid h-11 w-11 shrink-0 place-items-center rounded-[10px] font-display text-lg font-bold tabular-nums", step.tone)}>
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

          <div className="ir-3d-surface-static overflow-x-auto rounded-[10px]">
            <table className="w-full border-collapse text-left text-[13px] sm:text-sm">
              <thead className="border-b border-border bg-page">
                <tr>
                  <th className="px-3 py-3 font-display text-sm font-semibold text-ink sm:px-4 sm:text-base">Feature</th>
                  <th className="px-3 py-3 font-display text-sm font-semibold text-ink sm:px-4 sm:text-base">
                    Free <span className="block font-bold text-primary tabular-nums sm:ml-1 sm:inline">₹0</span>
                  </th>
                  <th className="border-l border-[#E6CBB3] bg-[linear-gradient(180deg,#FDF3E9_0%,#F8E7D6_100%)] px-3 py-3 font-display text-sm font-semibold text-[#A4480F] sm:px-4 sm:text-base">
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span>Premium</span>
                      <span className="rounded-full bg-[#D46520] px-2 py-0.5 text-[11px] font-bold text-white">Popular</span>
                    </span>
                    <span className="block font-bold tabular-nums sm:ml-1.5 sm:inline">₹4,000/yr</span>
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
                  <tr key={row.label} className="transition-colors hover:bg-[#F7F9FC]">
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
        <section className="border-t border-[#E2E6EB] bg-[#F8F9FB] py-6">
          <div className="ir-container grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="ir-3d-card flex items-center gap-3 rounded-[10px] px-3.5 py-3 font-medium text-ink">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-[#EBF2FC] text-[#2D5FA8]">
                <Wrench className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Machine-level spec plates</span>
            </div>
            <div className="ir-3d-card flex items-center gap-3 rounded-[10px] px-3.5 py-3 font-medium text-ink">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-[#E6F4EE] text-[#197A58]">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Direct WhatsApp connect</span>
            </div>
            <div className="ir-3d-card flex items-center gap-3 rounded-[10px] px-3.5 py-3 font-medium text-ink">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-[#E6F3F5] text-[#1B717D]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Zone-level Belagavi coverage</span>
            </div>
            <div className="ir-3d-card flex items-center gap-3 rounded-[10px] px-3.5 py-3 font-medium text-ink">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-[#EEF0FA] text-[#4C4F8C]">
                <Languages className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>English, ಕನ್ನಡ, हिंदी, मराठी</span>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
