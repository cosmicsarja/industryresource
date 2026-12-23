import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useCategories, ZONES } from "@/lib/marketplace";
import { toast } from "sonner";
import { Plus, Trash2, Save, ExternalLink, Wrench, Building2, Clock } from "lucide-react";

export interface EditableVendorProfile {
  id: string;
  business_name: string;
  slug: string;
  category_id: string | null;
  zone: string | null;
  full_address: string | null;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  established_year: number | null;
  employee_count: string | null;
  description: string | null;
  description_kn: string | null;
  machine_list: unknown;
  working_hours: unknown;
  certifications?: string[] | null;
}

interface MachineRow {
  name: string;
  brand: string;
  capacity: string;
  count: string;
}

function parseMachines(raw: unknown): MachineRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((m) => ({
      name: typeof m.name === "string" ? m.name : "",
      brand: typeof m.brand === "string" ? m.brand : "",
      capacity: typeof m.capacity === "string" ? m.capacity : "",
      count: m.count !== undefined && m.count !== null ? String(m.count) : "",
    }));
}

function parseHours(raw: unknown): { mon_sat: string; sun: string } {
  if (typeof raw === "string") return { mon_sat: raw, sun: "" };
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    return {
      mon_sat: String(obj["Mon–Sat"] ?? obj["mon_sat"] ?? obj["weekdays"] ?? ""),
      sun: String(obj["Sunday"] ?? obj["sun"] ?? ""),
    };
  }
  return { mon_sat: "", sun: "" };
}

export function VendorProfileEditor({
  vendor,
  qc,
}: {
  vendor: EditableVendorProfile;
  qc: QueryClient;
}) {
  const { data: cats = [] } = useCategories();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    business_name: vendor.business_name ?? "",
    category_id: vendor.category_id ?? "",
    zone: vendor.zone ?? "",
    full_address: vendor.full_address ?? "",
    phone: vendor.phone ?? "",
    whatsapp: vendor.whatsapp ?? "",
    email: vendor.email ?? "",
    website: vendor.website ?? "",
    established_year: vendor.established_year ? String(vendor.established_year) : "",
    employee_count: vendor.employee_count ?? "",
    description: vendor.description ?? "",
    description_kn: vendor.description_kn ?? "",
    certifications: (vendor.certifications ?? []).join(", "),
  });
  const [machines, setMachines] = useState<MachineRow[]>(() => parseMachines(vendor.machine_list));
  const [hours, setHours] = useState<{ mon_sat: string; sun: string }>(() =>
    parseHours(vendor.working_hours),
  );

  useEffect(() => {
    setForm({
      business_name: vendor.business_name ?? "",
      category_id: vendor.category_id ?? "",
      zone: vendor.zone ?? "",
      full_address: vendor.full_address ?? "",
      phone: vendor.phone ?? "",
      whatsapp: vendor.whatsapp ?? "",
      email: vendor.email ?? "",
      website: vendor.website ?? "",
      established_year: vendor.established_year ? String(vendor.established_year) : "",
      employee_count: vendor.employee_count ?? "",
      description: vendor.description ?? "",
      description_kn: vendor.description_kn ?? "",
      certifications: (vendor.certifications ?? []).join(", "),
    });
    setMachines(parseMachines(vendor.machine_list));
    setHours(parseHours(vendor.working_hours));
  }, [vendor]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.business_name.trim()) {
      toast.error("Business name is required.");
      return;
    }
    if (!form.phone.trim()) {
      toast.error("Contact phone number is required.");
      return;
    }

    setSaving(true);
    try {
      const cleanedMachines = machines
        .filter((m) => m.name.trim())
        .map((m) => ({
          name: m.name.trim(),
          ...(m.brand.trim() ? { brand: m.brand.trim() } : {}),
          ...(m.capacity.trim() ? { capacity: m.capacity.trim() } : {}),
          ...(m.count.trim() ? { count: Number(m.count) || m.count.trim() } : {}),
        }));

      const whObj: Record<string, string> = {};
      if (hours.mon_sat.trim()) whObj["Mon–Sat"] = hours.mon_sat.trim();
      if (hours.sun.trim()) whObj["Sunday"] = hours.sun.trim();

      const certs = form.certifications
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

      const { error } = await supabase
        .from("vendors")
        .update({
          business_name: form.business_name.trim(),
          category_id: form.category_id || null,
          zone: (form.zone || null) as never,
          full_address: form.full_address.trim() || null,
          phone: form.phone.trim(),
          whatsapp: form.whatsapp.trim() || form.phone.trim(),
          email: form.email.trim() || null,
          website: form.website.trim() || null,
          established_year: form.established_year ? Number(form.established_year) || null : null,
          employee_count: form.employee_count.trim() || null,
          description: form.description.trim() || null,
          description_kn: form.description_kn.trim() || null,
          certifications: certs.length > 0 ? certs : null,
          machine_list: cleanedMachines,
          working_hours: Object.keys(whObj).length > 0 ? whObj : null,
        })
        .eq("id", vendor.id);

      if (error) throw error;

      toast.success("Workshop profile updated!");
      void qc.invalidateQueries({ queryKey: ["my-vendor-full"] });
      void qc.invalidateQueries({ queryKey: ["vendor", vendor.slug] });
      void qc.invalidateQueries({ queryKey: ["vendors"] });
      void qc.invalidateQueries({ queryKey: ["featured-vendors"] });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const updateMachine = (idx: number, patch: Partial<MachineRow>) => {
    setMachines((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-border bg-surface px-4 py-3">
        <div>
          <h2 className="font-display text-lg font-bold text-primary">Workshop profile &amp; machines</h2>
          <p className="text-[13px] text-muted-text">
            Changes update your public profile, spec plate, and machine search filters immediately.
          </p>
        </div>
        <Button asChild variant="outline" size="touch">
          <Link to="/vendor/$slug" params={{ slug: vendor.slug }}>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            View live profile
          </Link>
        </Button>
      </div>

      {/* Business details */}
      <Card>
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
            Business &amp; contact details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="vp-name">Business name *</Label>
            <Input
              id="vp-name"
              required
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="vp-cat">Primary category</Label>
            <Select
              value={form.category_id || "none"}
              onValueChange={(v) => setForm({ ...form, category_id: v === "none" ? "" : v })}
            >
              <SelectTrigger id="vp-cat" className="mt-1"><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select category</SelectItem>
                {cats.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="vp-zone">Industrial zone</Label>
            <Select
              value={form.zone || "none"}
              onValueChange={(v) => setForm({ ...form, zone: v === "none" ? "" : v })}
            >
              <SelectTrigger id="vp-zone" className="mt-1"><SelectValue placeholder="Select zone" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select zone</SelectItem>
                {ZONES.map((z) => (
                  <SelectItem key={z} value={z}>{z}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="vp-phone">Phone number *</Label>
            <Input
              id="vp-phone"
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="vp-wa">WhatsApp number</Label>
            <Input
              id="vp-wa"
              type="tel"
              placeholder="Same as phone if blank"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="vp-email">Business email</Label>
            <Input
              id="vp-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="vp-web">Website</Label>
            <Input
              id="vp-web"
              type="url"
              placeholder="https://"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="vp-est">Established year</Label>
            <Input
              id="vp-est"
              type="number"
              min={1900}
              max={new Date().getFullYear()}
              placeholder="e.g. 2008"
              value={form.established_year}
              onChange={(e) => setForm({ ...form, established_year: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="vp-emp">Team size</Label>
            <Input
              id="vp-emp"
              placeholder="e.g. 10–20"
              value={form.employee_count}
              onChange={(e) => setForm({ ...form, employee_count: e.target.value })}
              className="mt-1"
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="vp-addr">Full workshop address</Label>
            <Input
              id="vp-addr"
              placeholder="Plot number, cross road, landmark, Belagavi"
              value={form.full_address}
              onChange={(e) => setForm({ ...form, full_address: e.target.value })}
              className="mt-1"
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="vp-cert">Certifications (comma-separated)</Label>
            <Input
              id="vp-cert"
              placeholder="e.g. ISO 9001:2015, MSME Udyam"
              value={form.certifications}
              onChange={(e) => setForm({ ...form, certifications: e.target.value })}
              className="mt-1"
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="vp-desc">About your workshop (English)</Label>
            <Textarea
              id="vp-desc"
              rows={4}
              placeholder="Describe the jobs you undertake, tolerances, materials handled, and industries served..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1"
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="vp-desc-kn">About your workshop (Kannada — optional)</Label>
            <Textarea
              id="vp-desc-kn"
              rows={3}
              value={form.description_kn}
              onChange={(e) => setForm({ ...form, description_kn: e.target.value })}
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Working hours */}
      <Card>
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
            Working hours
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="vp-hrs-week">Mon–Sat</Label>
            <Input
              id="vp-hrs-week"
              placeholder="e.g. 9:00 AM – 6:30 PM"
              value={hours.mon_sat}
              onChange={(e) => setHours({ ...hours, mon_sat: e.target.value })}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="vp-hrs-sun">Sunday</Label>
            <Input
              id="vp-hrs-sun"
              placeholder="e.g. Closed"
              value={hours.sun}
              onChange={(e) => setHours({ ...hours, sun: e.target.value })}
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Machine capabilities / Spec plate editor */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />
            Machines &amp; capabilities ({machines.length})
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMachines((prev) => [...prev, { name: "", brand: "", capacity: "", count: "1" }])}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add machine
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 pt-5">
          {machines.length === 0 ? (
            <p className="rounded-[4px] border border-dashed border-input-border bg-page p-4 text-center text-sm text-muted-text">
              Add your machines (e.g. CNC Turning, VMC, Radial Drill) so buyers can filter by capability and requirements can auto-match to you.
            </p>
          ) : (
            machines.map((m, i) => (
              <div
                key={i}
                className="grid gap-2.5 rounded-[4px] border border-border bg-page p-3 sm:grid-cols-[1.5fr_1fr_1fr_80px_auto] sm:items-end"
              >
                <div>
                  <Label htmlFor={`vm-name-${i}`} className="text-[12px]">Machine type *</Label>
                  <Input
                    id={`vm-name-${i}`}
                    placeholder="e.g. CNC Turning"
                    value={m.name}
                    onChange={(e) => updateMachine(i, { name: e.target.value })}
                    className="mt-1 bg-surface"
                  />
                </div>
                <div>
                  <Label htmlFor={`vm-brand-${i}`} className="text-[12px]">Brand / make</Label>
                  <Input
                    id={`vm-brand-${i}`}
                    placeholder="e.g. Jyoti / Ace"
                    value={m.brand}
                    onChange={(e) => updateMachine(i, { brand: e.target.value })}
                    className="mt-1 bg-surface"
                  />
                </div>
                <div>
                  <Label htmlFor={`vm-cap-${i}`} className="text-[12px]">Capacity / size</Label>
                  <Input
                    id={`vm-cap-${i}`}
                    placeholder="e.g. Ø300 × 600mm"
                    value={m.capacity}
                    onChange={(e) => updateMachine(i, { capacity: e.target.value })}
                    className="mt-1 bg-surface"
                  />
                </div>
                <div>
                  <Label htmlFor={`vm-qty-${i}`} className="text-[12px]">Qty</Label>
                  <Input
                    id={`vm-qty-${i}`}
                    type="number"
                    min={1}
                    placeholder="1"
                    value={m.count}
                    onChange={(e) => updateMachine(i, { count: e.target.value })}
                    className="mt-1 bg-surface tabular-nums"
                  />
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-10 w-10 text-danger hover:bg-danger-bg justify-self-end"
                  aria-label="Remove machine"
                  onClick={() => setMachines((prev) => prev.filter((_, idx) => idx !== i))}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="submit" size="lg" loading={saving} className="w-full sm:w-auto">
          <Save className="h-4 w-4" aria-hidden="true" />
          Save profile changes
        </Button>
      </div>
    </form>
  );
}
