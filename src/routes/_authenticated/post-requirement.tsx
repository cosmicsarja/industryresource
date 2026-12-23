import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useCategories, ZONES } from "@/lib/marketplace";
import { useFormDraft } from "@/lib/form-utils";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/post-requirement")({
  head: () => ({ meta: [{ title: "Post a Requirement | IndustryResource" }] }),
  component: PostRequirementPage,
});

const BUDGETS = ["₹0 - ₹5,000", "₹5,000 - ₹25,000", "₹25,000 - ₹1,00,000", "₹1,00,000+"];
const INITIAL_FORM = {
  title: "",
  description: "",
  category_id: "none",
  zone_preference: "any",
  material: "",
  quantity: "",
  budget_range: "none",
  deadline: "",
  is_urgent: false,
};

function PostRequirementPage() {
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm, clearDraft, hasDraft] = useFormDraft("ir_draft_requirement_v1", INITIAL_FORM);
  const { data: categories = [] } = useCategories();

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.title.trim().length < 5) next.title = "Enter a clear job title (at least 5 characters).";
    if (form.description.trim().length < 15) next.description = "Describe what you need (at least 15 characters).";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      toast.error("Please sign in to post a requirement.");
      setBusy(false);
      return;
    }

    // Matches current live schema (no requirements.city column until migration 20260727180000 is applied)
    const { error } = await supabase.from("requirements").insert({
      customer_id: u.user.id,
      title: form.title.trim(),
      description: form.description.trim(),
      category_id: form.category_id === "none" ? null : form.category_id,
      zone_preference: form.zone_preference === "any" ? null : (form.zone_preference as never),
      material: form.material.trim() || null,
      quantity: form.quantity.trim() || null,
      budget_range: form.budget_range === "none" ? null : form.budget_range,
      deadline: form.deadline || null,
      is_urgent: form.is_urgent,
    });
    setBusy(false);

    if (error) {
      toast.error(error.message || "Failed to post requirement.");
      return;
    }

    clearDraft();
    setSubmitted(true);
    toast.success("Requirement posted.");
  };

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />
      <main className="ir-container max-w-2xl flex-1 py-6 md:py-10">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Requirements", to: "/requirements" }, { label: "Post requirement" }]} />

        {submitted ? (
          <div className="mt-6 rounded-[6px] border border-success/25 bg-surface p-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-[4px] border border-success/25 bg-success-bg text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-primary">Requirement posted</h1>
            <p className="mt-2 text-sm text-muted-text">
              Your job request is now live on the Requirements board for Belagavi workshops to review and quote.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild size="touch">
                <Link to="/customer-dashboard" search={{ tab: "requirements" } as never}>
                  Manage my requirements &amp; quotes
                </Link>
              </Button>
              <Button asChild variant="outline" size="touch">
                <Link to="/requirements">View requirements board</Link>
              </Button>
              <Button variant="ghost" size="touch" onClick={() => setSubmitted(false)}>
                Post another
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h1 className="font-display text-[26px] font-bold text-primary md:text-[32px]">Post a requirement</h1>
                <p className="mt-1 text-sm text-muted-text">
                  Share your job details, quantity, and preferred Belagavi zone.
                </p>
              </div>
              {hasDraft && (
                <button
                  type="button"
                  onClick={clearDraft}
                  className="text-[13px] font-semibold text-link hover:underline cursor-pointer"
                >
                  Clear saved draft
                </button>
              )}
            </div>

            <form onSubmit={onSubmit} noValidate className="mt-5 space-y-5 rounded-[6px] border border-border bg-surface p-5 md:p-6">
              <div>
                <Label htmlFor="req-title" className="text-[13px] font-semibold text-ink">
                  Job title *
                </Label>
                <Input
                  id="req-title"
                  value={form.title}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, title: e.target.value }));
                    if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
                  }}
                  placeholder="e.g. CNC turning for 100 MS bushes"
                  maxLength={120}
                  aria-invalid={Boolean(errors.title)}
                  className="mt-1"
                />
                {errors.title && (
                  <p className="mt-1 flex items-center gap-1 text-[13px] text-danger">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.title}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="req-desc" className="text-[13px] font-semibold text-ink">
                  Description *
                </Label>
                <Textarea
                  id="req-desc"
                  rows={4}
                  value={form.description}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, description: e.target.value }));
                    if (errors.description) setErrors((prev) => ({ ...prev, description: "" }));
                  }}
                  placeholder="Include material grade, dimensions, tolerances, surface finish, or drawing availability."
                  maxLength={2000}
                  aria-invalid={Boolean(errors.description)}
                  className="mt-1"
                />
                {errors.description && (
                  <p className="mt-1 flex items-center gap-1 text-[13px] text-danger">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-[13px] font-semibold text-ink">Category</Label>
                  <Select value={form.category_id} onValueChange={(v) => setForm((prev) => ({ ...prev, category_id: v }))}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Any category</SelectItem>
                      {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-[13px] font-semibold text-ink">Preferred zone</Label>
                  <Select value={form.zone_preference} onValueChange={(v) => setForm((prev) => ({ ...prev, zone_preference: v }))}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Any zone" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any Belagavi zone</SelectItem>
                      {ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="req-material" className="text-[13px] font-semibold text-ink">Material</Label>
                  <Input
                    id="req-material"
                    value={form.material}
                    onChange={(e) => setForm((prev) => ({ ...prev, material: e.target.value }))}
                    placeholder="e.g. EN8, MS, SS 304, CI"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="req-qty" className="text-[13px] font-semibold text-ink">Quantity</Label>
                  <Input
                    id="req-qty"
                    value={form.quantity}
                    onChange={(e) => setForm((prev) => ({ ...prev, quantity: e.target.value }))}
                    placeholder="e.g. 50 pcs / 200 kg"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label className="text-[13px] font-semibold text-ink">Estimated budget</Label>
                  <Select value={form.budget_range} onValueChange={(v) => setForm((prev) => ({ ...prev, budget_range: v }))}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select range" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not decided</SelectItem>
                      {BUDGETS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="req-deadline" className="text-[13px] font-semibold text-ink">Deadline</Label>
                  <Input
                    id="req-deadline"
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm((prev) => ({ ...prev, deadline: e.target.value }))}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-[4px] border border-border bg-page px-4 py-3">
                <div>
                  <Label htmlFor="req-urgent" className="text-sm font-semibold text-ink cursor-pointer">
                    Mark as urgent
                  </Label>
                  <p className="text-[13px] text-muted-text">Highlights your job request at the top of the board.</p>
                </div>
                <Switch
                  id="req-urgent"
                  checked={form.is_urgent}
                  onCheckedChange={(v) => setForm((prev) => ({ ...prev, is_urgent: v }))}
                />
              </div>

              <Button type="submit" variant="action" size="lg" className="w-full" loading={busy}>
                {busy ? "Posting requirement…" : "Post requirement"}
              </Button>
              <p className="text-center text-[13px] text-muted-text">
                Draft is automatically saved on this device until you submit.
              </p>
            </form>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
