import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MachineCard, type MachineCardData } from "@/components/marketplace/machine-card";
import { ActiveFilterChips, MobileFilterSheet, ViewToggle, type FilterChip } from "@/components/filter-controls";
import { PaginationBar } from "@/components/pagination-bar";
import { EmptyState, ErrorState, ProductCardSkeleton } from "@/components/feedback-states";
import { useCategories, ZONES, CONDITIONS } from "@/lib/marketplace";
import { COMMON_MACHINE_TYPES } from "@/lib/specs-config";
import { supabase } from "@/integrations/supabase/client";
import { Search, Plus, Cog } from "lucide-react";

const PAGE_SIZE = 12;
const SITE_URL = "https://www.industryresource.in";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  machineType: z.string().optional(),
  condition: z.string().optional(),
  zone: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  sort: z.enum(["newest", "price_low", "price_high"]).optional(),
  view: z.enum(["grid", "list"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export const Route = createFileRoute("/machines")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Industrial Machines for Sale in Belagavi | IndustryResource" },
      {
        name: "description",
        content: "Browse new and used CNC, lathe, press, welding, and fabrication machines for sale directly from owners.",
      },
      { property: "og:title", content: "Industrial Machines for Sale | IndustryResource" },
      { property: "og:url", content: `${SITE_URL}/machines` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/machines` }],
  }),
  component: MachinesPage,
});

function MachinesPage() {
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();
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

  const { data: cats = [] } = useCategories();

  // Direct table query supports server-side pagination + machine_type filter without RPC mismatch on live DB
  const {
    data: result,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["machines-page", sp, page],
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let qb = supabase
        .from("machine_listings")
        .select(
          "id,slug,title,machine_type,brand,model,manufacture_year,condition,asking_price,price_type,quantity_available,specifications,zone,created_at",
          { count: "exact" },
        )
        .eq("is_active", true)
        .eq("is_sold", false);

      if (sp.q?.trim()) {
        const term = sp.q.trim().replace(/[,%()]/g, "");
        qb = qb.or(`title.ilike.%${term}%,brand.ilike.%${term}%,machine_type.ilike.%${term}%,description.ilike.%${term}%`);
      }
      if (sp.category) qb = qb.eq("category_id", sp.category);
      if (sp.machineType) qb = qb.ilike("machine_type", `%${sp.machineType}%`);
      if (sp.condition) qb = qb.eq("condition", sp.condition);
      if (sp.zone) qb = qb.eq("zone", sp.zone);
      if (sp.minPrice !== undefined) qb = qb.gte("asking_price", sp.minPrice);
      if (sp.maxPrice !== undefined) qb = qb.lte("asking_price", sp.maxPrice);

      if (sp.sort === "price_low") qb = qb.order("asking_price", { ascending: true, nullsFirst: false });
      else if (sp.sort === "price_high") qb = qb.order("asking_price", { ascending: false, nullsFirst: false });
      else qb = qb.order("created_at", { ascending: false });

      const { data, error, count } = await qb.range(from, to);
      if (error) throw error;
      return { rows: (data ?? []) as unknown as MachineCardData[], total: count ?? 0 };
    },
  });

  const machines = result?.rows ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const ids = useMemo(() => machines.map((m) => m.id), [machines]);
  const { data: primaryPhotos = {} } = useQuery({
    queryKey: ["machine-primary-photos", ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("machine_photos")
        .select("machine_id,photo_url,is_primary,sort_order")
        .in("machine_id", ids)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      const map: Record<string, string> = {};
      for (const p of data ?? []) {
        if (!map[p.machine_id] || p.is_primary) map[p.machine_id] = p.photo_url;
      }
      return map;
    },
  });

  const chips: FilterChip[] = [];
  if (sp.q) chips.push({ key: "q", label: `Search: "${sp.q}"`, onRemove: () => setFilter({ q: undefined }) });
  if (sp.machineType) chips.push({ key: "machineType", label: sp.machineType, onRemove: () => setFilter({ machineType: undefined }) });
  if (sp.category) {
    const label = cats.find((c) => c.id === sp.category)?.name ?? "Category";
    chips.push({ key: "category", label, onRemove: () => setFilter({ category: undefined }) });
  }
  if (sp.condition) {
    const label = CONDITIONS.find((c) => c.value === sp.condition)?.label ?? sp.condition;
    chips.push({ key: "condition", label, onRemove: () => setFilter({ condition: undefined }) });
  }
  if (sp.zone) chips.push({ key: "zone", label: sp.zone, onRemove: () => setFilter({ zone: undefined }) });
  if (sp.minPrice !== undefined) chips.push({ key: "minPrice", label: `Min ₹${sp.minPrice.toLocaleString("en-IN")}`, onRemove: () => setFilter({ minPrice: undefined }) });
  if (sp.maxPrice !== undefined) chips.push({ key: "maxPrice", label: `Max ₹${sp.maxPrice.toLocaleString("en-IN")}`, onRemove: () => setFilter({ maxPrice: undefined }) });

  const filterForm = (
    <div className="space-y-4">
      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Machine type</Label>
        <Select value={sp.machineType ?? "all"} onValueChange={(v) => setFilter({ machineType: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All machine types</SelectItem>
            {COMMON_MACHINE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Category</Label>
        <Select value={sp.category ?? "all"} onValueChange={(v) => setFilter({ category: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Condition</Label>
        <Select value={sp.condition ?? "all"} onValueChange={(v) => setFilter({ condition: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All conditions</SelectItem>
            {CONDITIONS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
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
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Price range (₹)</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            placeholder="Min ₹"
            value={sp.minPrice ?? ""}
            onChange={(e) => setFilter({ minPrice: e.target.value ? Number(e.target.value) : undefined })}
          />
          <Input
            type="number"
            placeholder="Max ₹"
            value={sp.maxPrice ?? ""}
            onChange={(e) => setFilter({ maxPrice: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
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

      <section className="border-b border-primary-hover bg-primary py-7 text-primary-foreground">
        <div className="ir-container">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Machines" }]} className="mb-2 [&_a]:text-footer-foreground [&_span]:text-primary-foreground [&_svg]:text-footer-foreground" />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[24px] font-bold text-primary-foreground md:text-[32px]">
                Industrial machines for sale
              </h1>
              <p className="mt-1 text-sm text-footer-foreground">
                New and used machines listed directly by sellers. No middlemen.
              </p>
            </div>
            <Button asChild size="touch" variant="outline" className="border-white bg-surface text-primary hover:bg-page">
              <Link to="/machines/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Sell your machine
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="ir-container flex flex-1 gap-6 py-6">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-[164px] rounded-[6px] border border-border bg-surface p-4">
            <h2 className="mb-4 border-b border-border pb-2 font-display text-base font-bold text-primary">Filters</h2>
            {filterForm}
          </div>
        </aside>

        <main id="main-content" className="min-w-0 flex-1 space-y-4">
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
                <Input
                  value={qInput}
                  onChange={(e) => setQInput(e.target.value)}
                  placeholder="Search machines, brand, model..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" size="touch">Search</Button>
            </form>
            <div className="flex items-center gap-2">
              <MobileFilterSheet activeCount={chips.length} resultCount={total} onReset={resetAll}>
                {filterForm}
              </MobileFilterSheet>
              <Select value={sp.sort ?? "newest"} onValueChange={(v) => setFilter({ sort: v })}>
                <SelectTrigger className="flex-1 sm:w-44 sm:flex-none"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="price_low">Price: low to high</SelectItem>
                  <SelectItem value="price_high">Price: high to low</SelectItem>
                </SelectContent>
              </Select>
              <ViewToggle view={view} onChange={(next) => setFilter({ view: next }, false)} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-text tabular-nums">
              {isLoading ? "Loading machines..." : `${total} machine${total === 1 ? "" : "s"} found`}
            </p>
            <ActiveFilterChips chips={chips} onResetAll={resetAll} />
          </div>

          {isLoading ? (
            <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
              {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : isError ? (
            <ErrorState title="Couldn't load machines" onRetry={() => refetch()} />
          ) : machines.length === 0 ? (
            <EmptyState
              icon={Cog}
              title={chips.length > 0 ? "No machines match your filters" : "No machines listed yet"}
              description={
                chips.length > 0
                  ? "Reset filters or post a requirement to source this machine."
                  : "List a used or new CNC, lathe, press, or welding machine for Belagavi buyers."
              }
              primaryAction={
                chips.length > 0
                  ? { label: "Reset filters", onClick: resetAll, variant: "outline" }
                  : { label: "Sell your machine", to: "/machines/new", variant: "default" }
              }
              secondaryAction={{ label: "Post a requirement", to: "/post-requirement", variant: "action" }}
            />
          ) : (
            <>
              <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
                {machines.map((m) => (
                  <MachineCard key={m.id} m={{ ...m, primary_photo: primaryPhotos[m.id] ?? null }} layout={view} />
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
