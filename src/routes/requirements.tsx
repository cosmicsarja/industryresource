import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ActiveFilterChips, MobileFilterSheet, type FilterChip } from "@/components/filter-controls";
import { PaginationBar } from "@/components/pagination-bar";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/feedback-states";
import {
  RequirementMobileRow,
  RequirementTableRow,
  type RequirementRowData,
} from "@/components/requirement-row";
import { SendQuoteDialog, type QuoteTargetRequirement } from "@/components/send-quote-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useCategories, ZONES } from "@/lib/marketplace";
import { useLanguage } from "@/lib/i18n";
import { Plus, Search, ClipboardList } from "lucide-react";

const PAGE_SIZE = 15;
const SITE_URL = "https://www.industryresource.in";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  zone: z.string().optional(),
  urgent: z.coerce.boolean().optional(),
  sort: z.enum(["newest", "urgent"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  quote: z.string().optional(),
});

export const Route = createFileRoute("/requirements")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Open Industrial Requirements in Belagavi | IndustryResource" },
      {
        name: "description",
        content: "Browse open CNC, lathe, welding, fabrication, and material job requests in Belagavi or post your own requirement.",
      },
      { property: "og:title", content: "Open Industrial Requirements | IndustryResource" },
      { property: "og:url", content: `${SITE_URL}/requirements` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/requirements` }],
  }),
  component: RequirementsPage,
});

function RequirementsPage() {
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t } = useLanguage();
  const [qInput, setQInput] = useState(sp.q ?? "");
  const [quoteTarget, setQuoteTarget] = useState<QuoteTargetRequirement | null>(null);

  useEffect(() => {
    setQInput(sp.q ?? "");
  }, [sp.q]);

  const page = sp.page ?? 1;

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
    queryKey: ["requirements-open", sp, page],
    queryFn: async () => {
      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let qb = supabase
        .from("requirements")
        .select(
          "id,title,description,budget_range,quantity,zone_preference,is_urgent,created_at,category:categories(name)",
          { count: "exact" },
        )
        .eq("status", "open");

      if (sp.q?.trim()) {
        const term = sp.q.trim().replace(/[,%()]/g, "");
        qb = qb.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
      }
      if (sp.category) qb = qb.eq("category_id", sp.category);
      if (sp.zone) qb = qb.eq("zone_preference", sp.zone);
      if (sp.urgent) qb = qb.eq("is_urgent", true);

      if (sp.sort === "newest") {
        qb = qb.order("created_at", { ascending: false });
      } else {
        qb = qb.order("is_urgent", { ascending: false }).order("created_at", { ascending: false });
      }

      const { data, error, count } = await qb.range(from, to);
      if (error) throw error;
      return {
        rows: (data ?? []) as unknown as RequirementRowData[],
        total: count ?? 0,
      };
    },
  });

  const reqs = result?.rows ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Auto-open quote dialog when arriving from home page /auth redirect (?quote=<id>)
  useEffect(() => {
    if (!sp.quote) return;
    const found = reqs.find((r) => r.id === sp.quote);
    if (found) {
      setQuoteTarget(found);
      return;
    }
    let cancelled = false;
    supabase
      .from("requirements")
      .select("id,title,quantity,budget_range,zone_preference")
      .eq("id", sp.quote)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setQuoteTarget(data);
      });
    return () => { cancelled = true; };
  }, [sp.quote, reqs]);

  const chips: FilterChip[] = [];
  if (sp.q) chips.push({ key: "q", label: `Search: "${sp.q}"`, onRemove: () => setFilter({ q: undefined }) });
  if (sp.category) {
    const label = cats.find((c) => c.id === sp.category)?.name ?? "Category";
    chips.push({ key: "category", label, onRemove: () => setFilter({ category: undefined }) });
  }
  if (sp.zone) chips.push({ key: "zone", label: sp.zone, onRemove: () => setFilter({ zone: undefined }) });
  if (sp.urgent) chips.push({ key: "urgent", label: "Urgent only", onRemove: () => setFilter({ urgent: undefined }) });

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
        <Label htmlFor="req-urgent" className="text-sm font-medium text-ink cursor-pointer">
          Urgent only
        </Label>
        <Switch
          id="req-urgent"
          checked={!!sp.urgent}
          onCheckedChange={(v) => setFilter({ urgent: v ? true : undefined })}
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

      <header className="border-b border-primary-hover bg-primary py-7 text-primary-foreground">
        <div className="ir-container">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Requirements" }]} className="mb-2 [&_a]:text-footer-foreground [&_span]:text-primary-foreground [&_svg]:text-footer-foreground" />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[24px] font-bold text-primary-foreground md:text-[32px]">
                Open requirements
              </h1>
              <p className="mt-1 text-sm text-footer-foreground">
                Post your job requirement and receive direct quotes from relevant workshops.
              </p>
            </div>
            <Button asChild size="touch" variant="action">
              <Link to="/post-requirement">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t("postRequirement")}
              </Link>
            </Button>
          </div>
        </div>
      </header>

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
                  placeholder="Search requirements..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" size="touch">Search</Button>
            </form>
            <div className="flex items-center gap-2">
              <MobileFilterSheet activeCount={chips.length} resultCount={total} onReset={resetAll}>
                {filterForm}
              </MobileFilterSheet>
              <Select value={sp.sort ?? "urgent"} onValueChange={(v) => setFilter({ sort: v })}>
                <SelectTrigger className="flex-1 sm:w-44 sm:flex-none"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="urgent">Urgent first</SelectItem>
                  <SelectItem value="newest">Newest first</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-text tabular-nums">
              {isLoading ? "Loading requirements..." : `${total} open requirement${total === 1 ? "" : "s"}`}
            </p>
            <ActiveFilterChips chips={chips} onResetAll={resetAll} />
          </div>

          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : isError ? (
            <ErrorState title="Couldn't load requirements" onRetry={() => refetch()} />
          ) : reqs.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={chips.length > 0 ? "No requirements match your filters" : "No open requirements right now"}
              description={
                chips.length > 0
                  ? "Reset filters or post your own requirement."
                  : "Post a CNC, lathe, welding, or material requirement to get direct quotes."
              }
              primaryAction={
                chips.length > 0 ? { label: "Reset filters", onClick: resetAll, variant: "outline" } : undefined
              }
              secondaryAction={{ label: "Post a requirement", to: "/post-requirement", variant: "action" }}
            />
          ) : (
            <>
              <div className="overflow-hidden rounded-[6px] border border-border bg-surface">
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
                      {reqs.map((r) => (
                        <RequirementTableRow key={r.id} r={r} onSendQuote={(row) => setQuoteTarget(row)} />
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="md:hidden">
                  {reqs.map((r) => (
                    <RequirementMobileRow key={r.id} r={r} onSendQuote={(row) => setQuoteTarget(row)} />
                  ))}
                </div>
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

      {quoteTarget && (
        <SendQuoteDialog
          requirement={quoteTarget}
          onClose={() => {
            setQuoteTarget(null);
            if (sp.quote) setFilter({ quote: undefined }, false);
          }}
        />
      )}
    </div>
  );
}
