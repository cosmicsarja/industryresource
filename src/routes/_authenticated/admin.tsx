import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VerifiedBadge, FeaturedBadge, ZoneBadge } from "@/components/badges";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/feedback-states";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ShieldAlert, BadgeCheck, Award, Eye, EyeOff, Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin Moderation | IndustryResource" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { hasRole, loading } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "verified" | "unverified" | "inactive">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin = hasRole("admin");

  const {
    data: vendors = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    enabled: isAdmin,
    queryKey: ["admin-vendors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendors")
        .select(
          "id,business_name,slug,zone,phone,subscription_plan,is_verified,is_featured,is_active,created_at,category:categories(name)",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const updateVendor = async (id: string, patch: { is_verified?: boolean; is_active?: boolean; is_featured?: boolean }) => {
    setBusyId(id);
    const { error } = await supabase.from("vendors").update(patch).eq("id", id);
    setBusyId(null);
    if (error) {
      toast.error(error.message || "Update failed.");
      return;
    }
    toast.success("Vendor updated.");
    qc.invalidateQueries({ queryKey: ["admin-vendors"] });
    qc.invalidateQueries({ queryKey: ["vendors"] });
    qc.invalidateQueries({ queryKey: ["featured-vendors"] });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-page">
        <Navbar />
        <main className="ir-container flex-1 py-12"><TableSkeleton rows={5} /></main>
        <Footer />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col bg-page">
        <Navbar />
        <main className="ir-container max-w-lg flex-1 py-16">
          <EmptyState
            icon={ShieldAlert}
            title="Admin access required"
            description="Your account does not have the admin role required to approve, verify, or reject listings."
            primaryAction={{ label: "Go home", to: "/", variant: "default" }}
          />
        </main>
        <Footer />
      </div>
    );
  }

  const filtered = vendors.filter((v) => {
    if (filter === "verified" && !v.is_verified) return false;
    if (filter === "unverified" && v.is_verified) return false;
    if (filter === "inactive" && v.is_active) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        v.business_name.toLowerCase().includes(q) ||
        (v.zone ?? "").toLowerCase().includes(q) ||
        (v.phone ?? "").includes(q)
      );
    }
    return true;
  });

  const stats = {
    total: vendors.length,
    active: vendors.filter((v) => v.is_active).length,
    verified: vendors.filter((v) => v.is_verified).length,
    featured: vendors.filter((v) => v.is_featured).length,
  };

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />
      <main id="main-content" className="ir-container flex-1 py-6 space-y-5">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Admin moderation" }]} />

        <div>
          <h1 className="font-display text-[26px] font-bold text-primary md:text-[32px]">Admin moderation</h1>
          <p className="text-sm text-muted-text">
            Approve, verify, feature, or deactivate workshop listings using existing admin RLS policies.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: "Total workshops", value: stats.total },
            { label: "Active", value: stats.active },
            { label: "Verified", value: stats.verified },
            { label: "Featured", value: stats.featured },
          ].map((s) => (
            <div key={s.label} className="rounded-[6px] border border-border bg-surface p-4">
              <p className="text-[13px] text-muted-text">{s.label}</p>
              <p className="mt-1 font-display text-2xl font-bold text-primary tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 rounded-[6px] border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" aria-hidden="true" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by business name, zone, or phone..."
              className="pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
            {(["all", "verified", "unverified", "inactive"] as const).map((tab) => (
              <Button
                key={tab}
                type="button"
                size="sm"
                variant={filter === tab ? "default" : "outline"}
                onClick={() => setFilter(tab)}
                className="min-h-[40px] capitalize sm:min-h-[36px]"
              >
                {tab}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={8} />
        ) : isError ? (
          <ErrorState title="Couldn't load vendor list" onRetry={() => refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No matching vendors" description="Try another search or status filter." />
        ) : (
          <div className="space-y-3">
            {/* Mobile stacked cards */}
            <div className="space-y-3 md:hidden">
              {filtered.map((v) => (
                <div key={v.id} className="rounded-[6px] border border-border bg-surface p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to="/vendor/$slug"
                        params={{ slug: v.slug }}
                        className="font-display text-base font-semibold text-ink hover:text-link hover:underline"
                      >
                        {v.business_name}
                      </Link>
                      <p className="text-[13px] text-muted-text capitalize">
                        {[v.category?.name, `${v.subscription_plan} plan`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 rounded-[4px] border px-2 py-0.5 text-[12px] font-semibold ${
                        v.is_active
                          ? "border-success/25 bg-success-bg text-success"
                          : "border-danger/25 bg-danger-bg text-danger"
                      }`}
                    >
                      {v.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <ZoneBadge zone={v.zone} />
                    {v.phone && <span className="tabular-nums text-ink">{v.phone}</span>}
                    {v.is_verified && <VerifiedBadge />}
                    {v.is_featured && <FeaturedBadge />}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <Button
                      size="touch"
                      variant={v.is_verified ? "secondary" : "outline"}
                      disabled={busyId === v.id}
                      onClick={() => updateVendor(v.id, { is_verified: !v.is_verified })}
                      className="px-2 text-[13px]"
                    >
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {v.is_verified ? "Unverify" : "Verify"}
                    </Button>
                    <Button
                      size="touch"
                      variant={v.is_featured ? "secondary" : "outline"}
                      disabled={busyId === v.id}
                      onClick={() => updateVendor(v.id, { is_featured: !v.is_featured })}
                      className="px-2 text-[13px]"
                    >
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      {v.is_featured ? "Unfeature" : "Feature"}
                    </Button>
                    <Button
                      size="touch"
                      variant={v.is_active ? "destructive" : "default"}
                      disabled={busyId === v.id}
                      onClick={() => updateVendor(v.id, { is_active: !v.is_active })}
                      className="px-2 text-[13px]"
                    >
                      {v.is_active ? (
                        <><EyeOff className="h-3.5 w-3.5" aria-hidden="true" />Reject</>
                      ) : (
                        <><Eye className="h-3.5 w-3.5" aria-hidden="true" />Approve</>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-[6px] border border-border bg-surface md:block">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="border-b border-border bg-page text-[13px] font-semibold text-muted-text">
                <tr>
                  <th className="px-4 py-2.5">Workshop</th>
                  <th className="px-4 py-2.5">Category / zone</th>
                  <th className="px-4 py-2.5">Phone</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-page/60">
                    <td className="px-4 py-3">
                      <Link
                        to="/vendor/$slug"
                        params={{ slug: v.slug }}
                        className="font-semibold text-ink hover:text-link hover:underline"
                      >
                        {v.business_name}
                      </Link>
                      <p className="text-[13px] text-muted-text capitalize">{v.subscription_plan} plan</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-ink">{v.category?.name ?? "—"}</div>
                      <div className="mt-1"><ZoneBadge zone={v.zone} /></div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink">{v.phone}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`inline-flex rounded-[4px] border px-2 py-0.5 text-[13px] font-semibold ${
                            v.is_active
                              ? "border-success/25 bg-success-bg text-success"
                              : "border-danger/25 bg-danger-bg text-danger"
                          }`}
                        >
                          {v.is_active ? "Active" : "Inactive"}
                        </span>
                        {v.is_verified && <VerifiedBadge />}
                        {v.is_featured && <FeaturedBadge />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant={v.is_verified ? "secondary" : "outline"}
                          disabled={busyId === v.id}
                          onClick={() => updateVendor(v.id, { is_verified: !v.is_verified })}
                        >
                          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          {v.is_verified ? "Unverify" : "Verify"}
                        </Button>
                        <Button
                          size="sm"
                          variant={v.is_featured ? "secondary" : "outline"}
                          disabled={busyId === v.id}
                          onClick={() => updateVendor(v.id, { is_featured: !v.is_featured })}
                        >
                          <Award className="h-3.5 w-3.5" aria-hidden="true" />
                          {v.is_featured ? "Unfeature" : "Feature"}
                        </Button>
                        <Button
                          size="sm"
                          variant={v.is_active ? "destructive" : "default"}
                          disabled={busyId === v.id}
                          onClick={() => updateVendor(v.id, { is_active: !v.is_active })}
                        >
                          {v.is_active ? (
                            <><EyeOff className="h-3.5 w-3.5" aria-hidden="true" />Reject</>
                          ) : (
                            <><Eye className="h-3.5 w-3.5" aria-hidden="true" />Approve</>
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
