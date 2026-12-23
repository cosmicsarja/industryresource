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
import { Switch } from "@/components/ui/switch";
import { MaterialCard, type MaterialCardData } from "@/components/marketplace/material-card";
import { ActiveFilterChips, MobileFilterSheet, ViewToggle, type FilterChip } from "@/components/filter-controls";
import { PaginationBar } from "@/components/pagination-bar";
import { EmptyState, ErrorState, ProductCardSkeleton } from "@/components/feedback-states";
import { useCategories, ZONES } from "@/lib/marketplace";
import { supabase } from "@/integrations/supabase/client";
import { Search, Plus, Package } from "lucide-react";

const PAGE_SIZE = 12;
const SITE_URL = "https://www.industryresource.in";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  zone: z.string().optional(),
  inStock: z.coerce.boolean().optional(),
  sort: z.enum(["newest", "price_low", "price_high"]).optional(),
  view: z.enum(["grid", "list"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export const Route = createFileRoute("/materials")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Industrial Materials & Spares in Belagavi | IndustryResource" },
      {
        name: "description",
        content: "Buy raw materials, spare parts, bearings, and components from Belagavi industrial suppliers.",
      },
      { property: "og:title", content: "Industrial Materials & Spares | IndustryResource" },
      { property: "og:url", content: `${SITE_URL}/materials` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/materials` }],
  }),
  component: MaterialsPage,
});

function MaterialsPage() {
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

  const {
    data: result,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["materials-page", sp, page],
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let qb = supabase
        .from("material_listings")
        .select(
          "id,slug,title,material_type,grade_or_spec,unit,price_per_unit,stock_quantity,is_in_stock,allow_online_payment,min_order_quantity,zone,created_at",
          { count: "exact" },
        )
        .eq("is_active", true);

      if (sp.q?.trim()) {
        const term = sp.q.trim().replace(/[,%()]/g, "");
        qb = qb.or(`title.ilike.%${term}%,material_type.ilike.%${term}%,grade_or_spec.ilike.%${term}%`);
      }
      if (sp.category) qb = qb.eq("category_id", sp.category);
      if (sp.zone) qb = qb.eq("zone", sp.zone);
      if (sp.inStock) qb = qb.eq("is_in_stock", true);

      if (sp.sort === "price_low") qb = qb.order("price_per_unit", { ascending: true, nullsFirst: false });
      else if (sp.sort === "price_high") qb = qb.order("price_per_unit", { ascending: false, nullsFirst: false });
      else qb = qb.order("created_at", { ascending: false });

      const { data, error, count } = await qb.range(from, to);
      if (error) throw error;
      return { rows: (data ?? []) as unknown as MaterialCardData[], total: count ?? 0 };
    },
  });

  const materials = result?.rows ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const ids = useMemo(() => materials.map((m) => m.id), [materials]);
  const { data: primaryPhotos = {} } = useQuery({
    queryKey: ["material-primary-photos", ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("material_photos")
        .select("material_id,photo_url,is_primary,sort_order")
        .in("material_id", ids)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      const map: Record<string, string> = {};
      for (const p of data ?? []) {
        if (!map[p.material_id] || p.is_primary) map[p.material_id] = p.photo_url;
      }
      return map;
    },
  });

  const chips: FilterChip[] = [];
  if (sp.q) chips.push({ key: "q", label: `Search: "${sp.q}"`, onRemove: () => setFilter({ q: undefined }) });
  if (sp.category) {
    const label = cats.find((c) => c.id === sp.category)?.name ?? "Category";
    chips.push({ key: "category", label, onRemove: () => setFilter({ category: undefined }) });
  }
  if (sp.zone) chips.push({ key: "zone", label: sp.zone, onRemove: () => setFilter({ zone: undefined }) });
  if (sp.inStock) chips.push({ key: "inStock", label: "In stock only", onRemove: () => setFilter({ inStock: undefined }) });

  const filterForm = (
    <div className="space-y-4">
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
        <Label className="mb-1.5 block text-[13px] font-semibold text-ink">Zone</Label>
        <Select value={sp.zone ?? "all"} onValueChange={(v) => setFilter({ zone: v === "all" ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All zones</SelectItem>
            {ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-between rounded-[4px] border border-border bg-page px-3 py-2.5">
        <Label htmlFor="mat-instock" className="text-sm font-medium text-ink cursor-pointer">
          In stock only
        </Label>
        <Switch
          id="mat-instock"
          checked={!!sp.inStock}
          onCheckedChange={(v) => setFilter({ inStock: v ? true : undefined })}
        />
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
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Materials" }]} className="mb-2 [&_a]:text-footer-foreground [&_span]:text-primary-foreground [&_svg]:text-footer-foreground" />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[24px] font-bold text-primary-foreground md:text-[32px]">
                Industrial materials &amp; spares
              </h1>
              <p className="mt-1 text-sm text-footer-foreground">
                Raw materials, spare parts, bearings and components. Order online or enquire directly.
              </p>
            </div>
            <Button asChild size="touch" variant="outline" className="border-white bg-surface text-primary hover:bg-page">
              <Link to="/materials/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Sell materials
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
                  placeholder="Search materials, grades, spares..."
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
              {isLoading ? "Loading materials..." : `${total} listing${total === 1 ? "" : "s"} found`}
            </p>
            <ActiveFilterChips chips={chips} onResetAll={resetAll} />
          </div>

          {isLoading ? (
            <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
              {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : isError ? (
            <ErrorState title="Couldn't load materials" onRetry={() => refetch()} />
          ) : materials.length === 0 ? (
            <EmptyState
              icon={Package}
              title={chips.length > 0 ? "No materials match your filters" : "No materials listed yet"}
              description={
                chips.length > 0
                  ? "Reset filters or post a requirement to source this material."
                  : "List raw materials, bearings, fasteners, or surplus stock for Belagavi buyers."
              }
              primaryAction={
                chips.length > 0
                  ? { label: "Reset filters", onClick: resetAll, variant: "outline" }
                  : { label: "Sell materials", to: "/materials/new", variant: "default" }
              }
              secondaryAction={{ label: "Post a requirement", to: "/post-requirement", variant: "action" }}
            />
          ) : (
            <>
              <div className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
                {materials.map((m) => (
                  <MaterialCard key={m.id} m={{ ...m, primary_photo: primaryPhotos[m.id] ?? null }} layout={view} />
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
