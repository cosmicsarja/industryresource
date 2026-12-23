import { useEffect, useState } from "react";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { supabase } from "@/integrations/supabase/client";
import { useCategories, ZONES, CONDITIONS, UNITS } from "@/lib/marketplace";

const PRICE_TYPES = [
  { value: "fixed", label: "Fixed price" },
  { value: "negotiable", label: "Negotiable" },
  { value: "on_request", label: "On request" },
] as const;
import { toast } from "sonner";
import { Plus, Trash2, Save } from "lucide-react";

function specsToPairs(raw: unknown): { k: string; v: string }[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [{ k: "", v: "" }];
  const entries = Object.entries(raw as Record<string, unknown>).map(([k, v]) => ({
    k,
    v: v === null || v === undefined ? "" : String(v),
  }));
  return entries.length > 0 ? entries : [{ k: "", v: "" }];
}

function pairsToSpecs(pairs: { k: string; v: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of pairs) {
    if (p.k.trim()) out[p.k.trim()] = p.v.trim();
  }
  return out;
}

// ─── Edit Machine Dialog ──────────────────────────────────────────────────────

export function EditMachineDialog({
  machineId,
  onClose,
  qc,
}: {
  machineId: string;
  onClose: () => void;
  qc: QueryClient;
}) {
  const { data: cats = [] } = useCategories();
  const [saving, setSaving] = useState(false);

  const { data: row, isLoading } = useQuery({
    queryKey: ["edit-machine-row", machineId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("machine_listings")
        .select("*")
        .eq("id", machineId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    title: "",
    category_id: "",
    machine_type: "",
    brand: "",
    model: "",
    manufacture_year: "",
    condition: "used_good",
    price_type: "negotiable",
    asking_price: "",
    quantity_available: "1",
    zone: "",
    description: "",
    description_kn: "",
    is_active: true,
    is_sold: false,
  });
  const [specs, setSpecs] = useState<{ k: string; v: string }[]>([{ k: "", v: "" }]);

  useEffect(() => {
    if (!row) return;
    setForm({
      title: row.title ?? "",
      category_id: row.category_id ?? "",
      machine_type: row.machine_type ?? "",
      brand: row.brand ?? "",
      model: row.model ?? "",
      manufacture_year: row.manufacture_year ? String(row.manufacture_year) : "",
      condition: row.condition ?? "used_good",
      price_type: row.price_type ?? "negotiable",
      asking_price: row.asking_price !== null ? String(row.asking_price) : "",
      quantity_available: String(row.quantity_available ?? 1),
      zone: row.zone ?? "",
      description: row.description ?? "",
      description_kn: row.description_kn ?? "",
      is_active: Boolean(row.is_active),
      is_sold: Boolean(row.is_sold),
    });
    setSpecs(specsToPairs(row.specifications));
  }, [row]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Title is required.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from("machine_listings")
        .update({
          title: form.title.trim(),
          category_id: form.category_id || null,
          machine_type: form.machine_type.trim() || null,
          brand: form.brand.trim() || null,
          model: form.model.trim() || null,
          manufacture_year: form.manufacture_year ? Number(form.manufacture_year) || null : null,
          condition: form.condition,
          price_type: form.price_type,
          asking_price:
            form.price_type === "on_request"
              ? null
              : form.asking_price
                ? Number(form.asking_price)
                : null,
          quantity_available: Math.max(1, Number(form.quantity_available) || 1),
          zone: form.zone || null,
          description: form.description.trim() || null,
          description_kn: form.description_kn.trim() || null,
          specifications: pairsToSpecs(specs),
          is_active: form.is_sold ? false : form.is_active,
          is_sold: form.is_sold,
        })
        .eq("id", machineId);
      if (error) throw error;
      toast.success("Machine listing updated!");
      void qc.invalidateQueries({ queryKey: ["my-machine-listings"] });
      void qc.invalidateQueries({ queryKey: ["machines-page"] });
      void qc.invalidateQueries({ queryKey: ["home-machines"] });
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update machine");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-primary">
            Edit machine listing
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted-text">Loading machine details…</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label htmlFor="em-title">Title *</Label>
              <Input id="em-title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Category</Label>
                <Select value={form.category_id || "none"} onValueChange={(v) => setForm({ ...form, category_id: v === "none" ? "" : v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select category</SelectItem>
                    {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="em-type">Machine type</Label>
                <Input id="em-type" value={form.machine_type} onChange={(e) => setForm({ ...form, machine_type: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="em-brand">Brand</Label>
                <Input id="em-brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="em-model">Model</Label>
                <Input id="em-model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="em-year">Manufacture year</Label>
                <Input id="em-year" type="number" value={form.manufacture_year} onChange={(e) => setForm({ ...form, manufacture_year: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label>Condition</Label>
                <Select value={form.condition} onValueChange={(v) => setForm({ ...form, condition: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{CONDITIONS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Price type</Label>
                <Select value={form.price_type} onValueChange={(v) => setForm({ ...form, price_type: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{PRICE_TYPES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {form.price_type !== "on_request" && (
                <div>
                  <Label htmlFor="em-price">Asking price (₹)</Label>
                  <Input id="em-price" type="number" value={form.asking_price} onChange={(e) => setForm({ ...form, asking_price: e.target.value })} className="mt-1 tabular-nums" />
                </div>
              )}
              <div>
                <Label htmlFor="em-qty">Quantity available</Label>
                <Input id="em-qty" type="number" min={1} value={form.quantity_available} onChange={(e) => setForm({ ...form, quantity_available: e.target.value })} className="mt-1 tabular-nums" />
              </div>
              <div>
                <Label>Zone</Label>
                <Select value={form.zone || "none"} onValueChange={(v) => setForm({ ...form, zone: v === "none" ? "" : v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select zone</SelectItem>
                    {ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-[4px] border border-border bg-page px-3 py-2.5">
                <Label htmlFor="em-active" className="cursor-pointer">Visible / Active</Label>
                <Switch id="em-active" checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
              </div>
              <div className="flex items-center justify-between rounded-[4px] border border-border bg-page px-3 py-2.5">
                <Label htmlFor="em-sold" className="cursor-pointer">Marked as sold</Label>
                <Switch id="em-sold" checked={form.is_sold} onCheckedChange={(v) => setForm({ ...form, is_sold: v })} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Specifications</Label>
              {specs.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <Input placeholder="Label" value={s.k} onChange={(e) => setSpecs((prev) => prev.map((x, idx) => (idx === i ? { ...x, k: e.target.value } : x)))} />
                  <Input placeholder="Value" value={s.v} onChange={(e) => setSpecs((prev) => prev.map((x, idx) => (idx === i ? { ...x, v: e.target.value } : x)))} />
                  <Button type="button" size="icon" variant="ghost" aria-label="Remove specification" onClick={() => setSpecs((prev) => prev.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                  </Button>
                </div>
              ))}
              <Button type="button" size="sm" variant="outline" onClick={() => setSpecs((prev) => [...prev, { k: "", v: "" }])}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add spec
              </Button>
            </div>

            <div>
              <Label htmlFor="em-desc">Description (English)</Label>
              <Textarea id="em-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1" />
            </div>

            <div>
              <Label htmlFor="em-desc-kn">Description (Kannada — optional)</Label>
              <Textarea id="em-desc-kn" rows={2} value={form.description_kn} onChange={(e) => setForm({ ...form, description_kn: e.target.value })} className="mt-1" />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" size="touch" onClick={onClose}>Cancel</Button>
              <Button type="submit" size="touch" loading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save changes
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Edit Material Dialog ─────────────────────────────────────────────────────

export function EditMaterialDialog({
  materialId,
  onClose,
  qc,
}: {
  materialId: string;
  onClose: () => void;
  qc: QueryClient;
}) {
  const { data: cats = [] } = useCategories();
  const [saving, setSaving] = useState(false);

  const { data: row, isLoading } = useQuery({
    queryKey: ["edit-material-row", materialId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("material_listings")
        .select("*")
        .eq("id", materialId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    title: "",
    category_id: "",
    material_type: "",
    grade_or_spec: "",
    unit: "kg",
    price_per_unit: "",
    min_order_quantity: "1",
    stock_quantity: "",
    zone: "",
    description: "",
    description_kn: "",
    is_in_stock: true,
    allow_online_payment: false,
    is_active: true,
  });
  const [specs, setSpecs] = useState<{ k: string; v: string }[]>([{ k: "", v: "" }]);

  useEffect(() => {
    if (!row) return;
    setForm({
      title: row.title ?? "",
      category_id: row.category_id ?? "",
      material_type: row.material_type ?? "",
      grade_or_spec: row.grade_or_spec ?? "",
      unit: row.unit ?? "kg",
      price_per_unit: row.price_per_unit !== null ? String(row.price_per_unit) : "",
      min_order_quantity: String(row.min_order_quantity ?? 1),
      stock_quantity: row.stock_quantity !== null ? String(row.stock_quantity) : "",
      zone: row.zone ?? "",
      description: row.description ?? "",
      description_kn: row.description_kn ?? "",
      is_in_stock: Boolean(row.is_in_stock),
      allow_online_payment: Boolean(row.allow_online_payment),
      is_active: Boolean(row.is_active),
    });
    setSpecs(specsToPairs(row.specifications));
  }, [row]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Title is required.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from("material_listings")
        .update({
          title: form.title.trim(),
          category_id: form.category_id || null,
          material_type: form.material_type.trim() || null,
          grade_or_spec: form.grade_or_spec.trim() || null,
          unit: form.unit,
          price_per_unit: form.price_per_unit ? Number(form.price_per_unit) : null,
          min_order_quantity: Math.max(1, Number(form.min_order_quantity) || 1),
          stock_quantity: form.stock_quantity ? Number(form.stock_quantity) : null,
          zone: form.zone || null,
          description: form.description.trim() || null,
          description_kn: form.description_kn.trim() || null,
          specifications: pairsToSpecs(specs),
          is_in_stock: form.is_in_stock,
          allow_online_payment: form.allow_online_payment,
          is_active: form.is_active,
        })
        .eq("id", materialId);
      if (error) throw error;
      toast.success("Material listing updated!");
      void qc.invalidateQueries({ queryKey: ["my-material-listings"] });
      void qc.invalidateQueries({ queryKey: ["materials-page"] });
      void qc.invalidateQueries({ queryKey: ["home-materials"] });
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update material");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-primary">
            Edit material / spare listing
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted-text">Loading material details…</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <Label htmlFor="emat-title">Title *</Label>
              <Input id="emat-title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Category</Label>
                <Select value={form.category_id || "none"} onValueChange={(v) => setForm({ ...form, category_id: v === "none" ? "" : v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select category</SelectItem>
                    {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="emat-type">Material type</Label>
                <Input id="emat-type" value={form.material_type} onChange={(e) => setForm({ ...form, material_type: e.target.value })} className="mt-1" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="emat-grade">Grade / specification</Label>
                <Input id="emat-grade" value={form.grade_or_spec} onChange={(e) => setForm({ ...form, grade_or_spec: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label>Unit</Label>
                <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{UNITS.map((u) => <SelectItem key={u} value={u}>per {u}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="emat-price">Price per unit (₹)</Label>
                <Input id="emat-price" type="number" value={form.price_per_unit} onChange={(e) => setForm({ ...form, price_per_unit: e.target.value })} className="mt-1 tabular-nums" />
              </div>
              <div>
                <Label htmlFor="emat-moq">Minimum order qty</Label>
                <Input id="emat-moq" type="number" min={1} value={form.min_order_quantity} onChange={(e) => setForm({ ...form, min_order_quantity: e.target.value })} className="mt-1 tabular-nums" />
              </div>
              <div>
                <Label htmlFor="emat-stock">Stock quantity</Label>
                <Input id="emat-stock" type="number" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} className="mt-1 tabular-nums" />
              </div>
              <div className="sm:col-span-2">
                <Label>Zone</Label>
                <Select value={form.zone || "none"} onValueChange={(v) => setForm({ ...form, zone: v === "none" ? "" : v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select zone</SelectItem>
                    {ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <div className="flex items-center justify-between gap-2 rounded-[4px] border border-border bg-page px-3 py-2.5">
                <Label htmlFor="emat-active" className="cursor-pointer">Active</Label>
                <Switch id="emat-active" checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-[4px] border border-border bg-page px-3 py-2.5">
                <Label htmlFor="emat-instock" className="cursor-pointer">In stock</Label>
                <Switch id="emat-instock" checked={form.is_in_stock} onCheckedChange={(v) => setForm({ ...form, is_in_stock: v })} />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-[4px] border border-border bg-page px-3 py-2.5">
                <Label htmlFor="emat-pay" className="cursor-pointer text-[13px]">Online pay</Label>
                <Switch id="emat-pay" checked={form.allow_online_payment} onCheckedChange={(v) => setForm({ ...form, allow_online_payment: v })} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Specifications</Label>
              {specs.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <Input placeholder="Label" value={s.k} onChange={(e) => setSpecs((prev) => prev.map((x, idx) => (idx === i ? { ...x, k: e.target.value } : x)))} />
                  <Input placeholder="Value" value={s.v} onChange={(e) => setSpecs((prev) => prev.map((x, idx) => (idx === i ? { ...x, v: e.target.value } : x)))} />
                  <Button type="button" size="icon" variant="ghost" aria-label="Remove specification" onClick={() => setSpecs((prev) => prev.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                  </Button>
                </div>
              ))}
              <Button type="button" size="sm" variant="outline" onClick={() => setSpecs((prev) => [...prev, { k: "", v: "" }])}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add spec
              </Button>
            </div>

            <div>
              <Label htmlFor="emat-desc">Description (English)</Label>
              <Textarea id="emat-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1" />
            </div>

            <div>
              <Label htmlFor="emat-desc-kn">Description (Kannada — optional)</Label>
              <Textarea id="emat-desc-kn" rows={2} value={form.description_kn} onChange={(e) => setForm({ ...form, description_kn: e.target.value })} className="mt-1" />
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" size="touch" onClick={onClose}>Cancel</Button>
              <Button type="submit" size="touch" loading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save changes
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
