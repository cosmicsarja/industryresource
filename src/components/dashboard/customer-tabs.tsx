import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { supabase } from "@/integrations/supabase/client";
import { compatibleSupabase } from "@/integrations/supabase/client-compat";
import { useCategories, ZONES, useMyVendor } from "@/lib/marketplace";
import { useLanguage, type Lang } from "@/lib/i18n";
import { useAuth } from "@/lib/use-auth";
import { toast } from "sonner";
import {
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Save,
  User,
  Factory,
  LogOut,
  KeyRound,
  Phone,
} from "lucide-react";

type ReqStatus = "open" | "in_progress" | "closed" | "fulfilled";

interface MyReqRow {
  id: string;
  title: string;
  description: string;
  category_id: string | null;
  zone_preference: string | null;
  quantity: string | null;
  budget_range: string | null;
  material: string | null;
  is_urgent: boolean;
  status: ReqStatus;
  quote_count: number;
  created_at: string;
  category?: { name: string } | null;
}

const REQ_STATUS_CLS: Record<ReqStatus, string> = {
  open: "border-success/25 bg-success-bg text-success",
  in_progress: "border-primary/25 bg-primary/10 text-primary",
  fulfilled: "border-success/25 bg-success-bg text-success",
  closed: "border-border bg-secondary text-muted-text",
};

export function MyRequirementsTab({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<MyReqRow | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: reqs = [], isLoading } = useQuery({
    queryKey: ["my-requirements", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("requirements")
        .select(
          "id,title,description,category_id,zone_preference,quantity,budget_range,material,is_urgent,status,quote_count,created_at,category:categories(name)",
        )
        .eq("customer_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as MyReqRow[];
    },
  });

  const updateStatus = async (id: string, status: ReqStatus) => {
    const { error } = await supabase.from("requirements").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(`Requirement marked as ${status.replace("_", " ")}`);
      void qc.invalidateQueries({ queryKey: ["my-requirements", userId] });
      void qc.invalidateQueries({ queryKey: ["requirements-open"] });
    }
  };

  const deleteReq = async (id: string, title: string) => {
    if (!window.confirm(`Delete requirement "${title}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("requirements").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Requirement deleted");
      void qc.invalidateQueries({ queryKey: ["my-requirements", userId] });
      void qc.invalidateQueries({ queryKey: ["requirements-open"] });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-primary">My posted requirements</h2>
          <p className="text-[13px] text-muted-text">
            Edit, close, delete, or review quotes sent by Belagavi workshops.
          </p>
        </div>
        <Button asChild variant="action" size="touch">
          <Link to="/post-requirement">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Post requirement
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-[6px] border border-border bg-surface" />
          ))}
        </div>
      ) : reqs.length === 0 ? (
        <div className="rounded-[6px] border border-dashed border-input-border bg-surface p-8 text-center">
          <ClipboardList className="mx-auto h-9 w-9 text-muted-text" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-2 font-semibold text-ink">You haven&apos;t posted any requirements yet</p>
          <p className="mt-1 text-sm text-muted-text">
            Post a CNC, lathe, welding, or material requirement to get direct quotes.
          </p>
          <Button asChild variant="action" size="touch" className="mt-4">
            <Link to="/post-requirement">Post your first requirement</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {reqs.map((r) => {
            const expanded = expandedId === r.id;
            return (
              <Card key={r.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-semibold text-ink">{r.title}</h3>
                        <span
                          className={`inline-flex rounded-[4px] border px-2 py-0.5 text-[12px] font-semibold capitalize ${REQ_STATUS_CLS[r.status]}`}
                        >
                          {r.status.replace("_", " ")}
                        </span>
                        {r.is_urgent && (
                          <span className="inline-flex rounded-[4px] border border-danger/30 bg-danger-bg px-2 py-0.5 text-[12px] font-semibold text-danger">
                            Urgent
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-muted-text line-clamp-2">{r.description}</p>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted-text">
                        {r.category?.name && <span>{r.category.name}</span>}
                        {r.zone_preference && <span>Zone: {r.zone_preference}</span>}
                        {r.quantity && <span>Qty: {r.quantity}</span>}
                        {r.budget_range && <span>Budget: {r.budget_range}</span>}
                        <span className="tabular-nums font-medium text-ink">
                          {r.quote_count} quote{r.quote_count === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setExpandedId(expanded ? null : r.id)}
                    >
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      Quotes ({r.quote_count})
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(r)}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    {r.status === "open" ? (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => void updateStatus(r.id, "fulfilled")}>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark fulfilled
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void updateStatus(r.id, "closed")}>
                          Close
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => void updateStatus(r.id, "open")}>
                        Reopen
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-bg ml-auto"
                      onClick={() => void deleteReq(r.id, r.title)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>

                  {expanded && <RequirementQuotesPanel requirementId={r.id} userId={userId} />}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {editing && (
        <EditRequirementDialog
          req={editing}
          userId={userId}
          onClose={() => setEditing(null)}
          qc={qc}
        />
      )}
    </div>
  );
}

function RequirementQuotesPanel({
  requirementId,
  userId,
}: {
  requirementId: string;
  userId: string;
}) {
  const qc = useQueryClient();
  const { data: quotes = [], isLoading } = useQuery({
    queryKey: ["req-quotes", requirementId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quotes")
        .select(
          "id,message,price_estimate,delivery_estimate,is_accepted,created_at,vendor:vendors(id,slug,business_name,zone,phone,whatsapp)",
        )
        .eq("requirement_id", requirementId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const acceptQuote = async (quoteId: string) => {
    const { error } = await supabase.from("quotes").update({ is_accepted: true }).eq("id", quoteId);
    if (error) toast.error(error.message);
    else {
      await supabase.from("requirements").update({ status: "in_progress" }).eq("id", requirementId);
      toast.success("Quote accepted!");
      void qc.invalidateQueries({ queryKey: ["req-quotes", requirementId] });
      void qc.invalidateQueries({ queryKey: ["my-requirements", userId] });
    }
  };

  if (isLoading) return <p className="py-2 text-sm text-muted-text">Loading quotes…</p>;
  if (quotes.length === 0) {
    return (
      <p className="rounded-[4px] border border-border bg-page p-3 text-sm text-muted-text">
        No quotes received yet. Relevant workshops in Belagavi can respond from the Requirements board.
      </p>
    );
  }

  return (
    <div className="space-y-2.5 rounded-[4px] border border-border bg-page p-3">
      {quotes.map((q) => {
        const v = q.vendor as {
          id?: string;
          slug?: string;
          business_name?: string;
          zone?: string | null;
          phone?: string;
          whatsapp?: string | null;
        } | null;
        return (
          <div key={q.id} className="rounded-[4px] border border-border bg-surface p-3 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                {v?.slug ? (
                  <Link
                    to="/vendor/$slug"
                    params={{ slug: v.slug }}
                    className="font-semibold text-link hover:underline"
                  >
                    {v.business_name}
                  </Link>
                ) : (
                  <span className="font-semibold text-ink">Workshop</span>
                )}
                {v?.zone && <span className="ml-2 text-[13px] text-muted-text">{v.zone}</span>}
              </div>
              {q.is_accepted && (
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-success/25 bg-success-bg px-2 py-0.5 text-[12px] font-semibold text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Accepted
                </span>
              )}
            </div>
            <p className="text-sm text-ink">{q.message}</p>
            <div className="flex flex-wrap gap-4 text-[13px] text-muted-text">
              {q.price_estimate && <span>Estimate: <strong className="text-ink">{q.price_estimate}</strong></span>}
              {q.delivery_estimate && <span>Delivery: <strong className="text-ink">{q.delivery_estimate}</strong></span>}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {!q.is_accepted && (
                <Button size="sm" onClick={() => void acceptQuote(q.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Accept quote
                </Button>
              )}
              {(v?.whatsapp || v?.phone) && (
                <WhatsAppButton
                  phone={v.whatsapp || v.phone}
                  vendorId={v.id}
                  vendorName={v.business_name}
                  label="WhatsApp"
                  size="sm"
                />
              )}
              {v?.phone && (
                <Button asChild size="sm" variant="outline">
                  <a href={`tel:${v.phone}`}>
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    Call
                  </a>
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EditRequirementDialog({
  req,
  userId,
  onClose,
  qc,
}: {
  req: MyReqRow;
  userId: string;
  onClose: () => void;
  qc: QueryClient;
}) {
  const { data: cats = [] } = useCategories();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: req.title,
    description: req.description,
    category_id: req.category_id ?? "",
    zone_preference: req.zone_preference ?? "",
    quantity: req.quantity ?? "",
    budget_range: req.budget_range ?? "",
    material: req.material ?? "",
    is_urgent: req.is_urgent,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast.error("Title and description are required.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from("requirements")
        .update({
          title: form.title.trim(),
          description: form.description.trim(),
          category_id: form.category_id || null,
          zone_preference: form.zone_preference || null,
          quantity: form.quantity.trim() || null,
          budget_range: form.budget_range.trim() || null,
          material: form.material.trim() || null,
          is_urgent: form.is_urgent,
        })
        .eq("id", req.id);
      if (error) throw error;
      toast.success("Requirement updated!");
      void qc.invalidateQueries({ queryKey: ["my-requirements", userId] });
      void qc.invalidateQueries({ queryKey: ["requirements-open"] });
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update requirement");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-primary">
            Edit requirement
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="er-title">Title *</Label>
            <Input id="er-title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="er-desc">Description *</Label>
            <Textarea id="er-desc" required rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Category</Label>
              <Select value={form.category_id || "none"} onValueChange={(v) => setForm({ ...form, category_id: v === "none" ? "" : v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Any category</SelectItem>
                  {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Zone preference</Label>
              <Select value={form.zone_preference || "any"} onValueChange={(v) => setForm({ ...form, zone_preference: v === "any" ? "" : v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any zone</SelectItem>
                  {ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="er-qty">Quantity</Label>
              <Input id="er-qty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="er-budget">Budget range</Label>
              <Input id="er-budget" value={form.budget_range} onChange={(e) => setForm({ ...form, budget_range: e.target.value })} className="mt-1" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="er-mat">Material</Label>
              <Input id="er-mat" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className="mt-1" />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-[4px] border border-border bg-page px-3 py-2.5">
            <Label htmlFor="er-urgent" className="cursor-pointer">Mark as urgent</Label>
            <Switch id="er-urgent" checked={form.is_urgent} onCheckedChange={(v) => setForm({ ...form, is_urgent: v })} />
          </div>
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" size="touch" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="touch" loading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Save changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Customer Account / Profile Editor ───────────────────────────────────────

export function AccountProfileTab({ userId, email }: { userId: string; email?: string | null }) {
  const { setLang } = useLanguage();
  const { signOut } = useAuth();
  const { data: myVendor } = useMyVendor(userId);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["my-profile", userId],
    queryFn: async () => {
      const { data, error } = await compatibleSupabase
        .from("profiles")
        .select("id,full_name,email,phone,whatsapp_number,preferred_language,notify_in_app,notify_whatsapp,notify_sms")
        .eq("id", userId)
        .maybeSingle();
      if (!error) return data;
      // Fallback if scripts/notifications_setup.sql hasn't been applied yet
      const base = await supabase
        .from("profiles")
        .select("id,full_name,email,phone,whatsapp_number,preferred_language")
        .eq("id", userId)
        .maybeSingle();
      if (base.error) throw base.error;
      return base.data
        ? { ...base.data, notify_in_app: true, notify_whatsapp: true, notify_sms: false }
        : null;
    },
  });

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    whatsapp_number: "",
    preferred_language: "en",
    notify_in_app: true,
    notify_whatsapp: true,
    notify_sms: false,
  });

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name ?? "",
      phone: profile.phone ?? "",
      whatsapp_number: profile.whatsapp_number ?? "",
      preferred_language: profile.preferred_language || "en",
      notify_in_app: profile.notify_in_app ?? true,
      notify_whatsapp: profile.notify_whatsapp ?? true,
      notify_sms: profile.notify_sms ?? false,
    });
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await compatibleSupabase
        .from("profiles")
        .update({
          full_name: form.full_name.trim() || null,
          phone: form.phone.trim() || null,
          whatsapp_number: form.whatsapp_number.trim() || null,
          preferred_language: form.preferred_language,
          notify_in_app: form.notify_in_app,
          notify_whatsapp: form.notify_whatsapp,
          notify_sms: form.notify_sms,
        })
        .eq("id", userId);
      if (error) {
        // Fallback if notify_* columns aren't migrated yet
        const retry = await supabase
          .from("profiles")
          .update({
            full_name: form.full_name.trim() || null,
            phone: form.phone.trim() || null,
            whatsapp_number: form.whatsapp_number.trim() || null,
            preferred_language: form.preferred_language,
          })
          .eq("id", userId);
        if (retry.error) throw retry.error;
      }

      if (["en", "kn", "hi", "mr"].includes(form.preferred_language)) {
        setLang(form.preferred_language as Lang);
      }
      toast.success("Profile saved!");
      void qc.invalidateQueries({ queryKey: ["my-profile", userId] });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4 text-primary" aria-hidden="true" />
            Account &amp; contact details
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          {isLoading ? (
            <p className="text-sm text-muted-text">Loading profile…</p>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <Label htmlFor="cp-email">Email</Label>
                <Input id="cp-email" value={profile?.email ?? email ?? ""} disabled className="mt-1 bg-page" />
              </div>
              <div>
                <Label htmlFor="cp-name">Full name</Label>
                <Input
                  id="cp-name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Your name or company contact"
                  className="mt-1"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="cp-phone">Phone number</Label>
                  <Input
                    id="cp-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="cp-wa">WhatsApp number</Label>
                  <Input
                    id="cp-wa"
                    type="tel"
                    value={form.whatsapp_number}
                    onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
                    placeholder="Optional"
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="cp-lang">Preferred language</Label>
                <Select
                  value={form.preferred_language}
                  onValueChange={(v) => setForm({ ...form, preferred_language: v })}
                >
                  <SelectTrigger id="cp-lang" className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="kn">ಕನ್ನಡ (Kannada)</SelectItem>
                    <SelectItem value="hi">हिंदी (Hindi)</SelectItem>
                    <SelectItem value="mr">मराठी (Marathi)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2.5 rounded-[4px] border border-border bg-page p-3.5">
                <div>
                  <p className="text-sm font-semibold text-ink">Automatic notifications</p>
                  <p className="text-[12px] text-muted-text">
                    Alerts for new leads, quotes, enquiries, and order updates sent to your linked mobile number above.
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                  <Label htmlFor="cp-n-inapp" className="cursor-pointer font-normal text-ink">
                    In-app notification bell
                  </Label>
                  <Switch
                    id="cp-n-inapp"
                    checked={form.notify_in_app}
                    onCheckedChange={(v) => setForm({ ...form, notify_in_app: v })}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="cp-n-wa" className="cursor-pointer font-normal text-ink">
                    WhatsApp alerts (queued until Cloud API connected)
                  </Label>
                  <Switch
                    id="cp-n-wa"
                    checked={form.notify_whatsapp}
                    onCheckedChange={(v) => setForm({ ...form, notify_whatsapp: v })}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="cp-n-sms" className="cursor-pointer font-normal text-ink">
                    SMS alerts (when SMS provider is enabled)
                  </Label>
                  <Switch
                    id="cp-n-sms"
                    checked={form.notify_sms}
                    onCheckedChange={(v) => setForm({ ...form, notify_sms: v })}
                  />
                </div>
              </div>
              <Button type="submit" size="touch" loading={saving} className="w-full sm:w-auto">
                <Save className="h-4 w-4" aria-hidden="true" />
                Save profile
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-base">Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            {myVendor ? (
              <>
                <Button asChild variant="default" size="touch" className="w-full justify-start">
                  <Link to="/dashboard">
                    <Factory className="h-4 w-4" aria-hidden="true" />
                    Manage {myVendor.business_name}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="touch" className="w-full justify-start">
                  <Link to="/vendor/$slug" params={{ slug: myVendor.slug }}>
                    <User className="h-4 w-4 text-primary" aria-hidden="true" />
                    View public profile
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild variant="outline" size="touch" className="w-full justify-start">
                <Link to="/register-vendor">
                  <Factory className="h-4 w-4 text-primary" aria-hidden="true" />
                  List your workshop (Free)
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" size="touch" className="w-full justify-start">
              <Link to="/auth/reset-password">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Reset password
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="touch"
              className="w-full justify-start text-danger hover:bg-danger-bg hover:text-danger"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
