import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/use-auth";
import { useCategories, useMyVendor, ZONES, CONDITIONS, slugify } from "@/lib/marketplace";
import { MACHINE_SPECS_CONFIG, COMMON_MACHINE_TYPES } from "@/lib/specs-config";
import { supabase } from "@/integrations/supabase/client";
import { compressImageFile } from "@/lib/form-utils";
import { toast } from "sonner";
import { Trash2, Plus, Upload, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/machines/new")({
  component: NewMachine,
});

function NewMachine() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: vendor } = useMyVendor(user?.id);
  const { data: cats = [] } = useCategories();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "", category_id: "", machine_type: "", brand: "", model: "",
    manufacture_year: "", condition: "used_good", description: "", description_kn: "",
    price_type: "negotiable", asking_price: "", quantity_available: "1", zone: "",
  });
  const [specs, setSpecs] = useState<{ k: string; v: string }[]>([{ k: "", v: "" }]);
  const [files, setFiles] = useState<File[]>([]);

  if (!vendor) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <div className="container mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold">You need a vendor profile first</h1>
          <p className="mt-2 text-muted-foreground">Register your business before listing machines.</p>
          <Button className="mt-4" onClick={() => navigate({ to: "/register-vendor" })}>Register Business</Button>
        </div>
        <Footer />
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const specsObj: Record<string, string> = {};
      for (const s of specs) if (s.k.trim()) specsObj[s.k.trim()] = s.v;

      const { data: inserted, error } = await supabase.from("machine_listings").insert({
        vendor_id: vendor.id,
        title: form.title,
        slug: slugify(form.title),
        category_id: form.category_id || null,
        machine_type: form.machine_type || null,
        brand: form.brand || null,
        model: form.model || null,
        manufacture_year: form.manufacture_year ? Number(form.manufacture_year) : null,
        condition: form.condition,
        description: form.description || null,
        description_kn: form.description_kn || null,
        specifications: specsObj,
        price_type: form.price_type,
        asking_price: form.price_type === "on_request" ? null : (form.asking_price ? Number(form.asking_price) : null),
        quantity_available: Number(form.quantity_available) || 1,
        zone: form.zone || vendor.zone || null,
      }).select("id,slug").single();
      if (error) throw error;

      let uploadedCount = 0;
      let failedCount = 0;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const rawExt = f.name.split(".").pop()?.toLowerCase() ?? "webp";
        const ext = ["jpg", "jpeg", "png", "webp", "gif"].includes(rawExt) ? rawExt : "webp";
        const path = `${vendor.id}/${inserted.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("machine-photos")
          .upload(path, f, { upsert: false, contentType: f.type || `image/${ext}` });
        if (upErr) {
          failedCount++;
          toast.error(`Photo upload failed: ${upErr.message}`);
          continue;
        }
        const { data: pub } = supabase.storage.from("machine-photos").getPublicUrl(path);
        const { error: dbErr } = await supabase.from("machine_photos").insert({
          machine_id: inserted.id,
          photo_url: pub.publicUrl,
          is_primary: uploadedCount === 0,
          sort_order: uploadedCount,
        });
        if (dbErr) {
          failedCount++;
          toast.error(`Could not save photo record: ${dbErr.message}`);
          continue;
        }
        uploadedCount++;
      }

      if (failedCount > 0 && uploadedCount === 0) {
        toast.warning("Listing published without photos. Run setup_all_photo_storage.sql in Supabase, then upload photos from your dashboard.");
      } else {
        toast.success(uploadedCount > 0 ? `Your machine is live with ${uploadedCount} photo${uploadedCount === 1 ? "" : "s"}!` : "Your machine is now listed!");
      }
      navigate({ to: "/machines/$slug", params: { slug: inserted.slug } });
    } catch (err: any) {
      toast.error(err.message || "Failed to create listing");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-display text-3xl font-bold">List a Machine for Sale</h1>
        <p className="mt-1 text-sm text-muted-foreground">Reach industrial buyers across our network.</p>

        <form onSubmit={submit} className="mt-6 space-y-6">
          <Card><CardContent className="space-y-3 p-5">
            <h2 className="font-display font-bold">Basic Information</h2>
            <Input required placeholder="Title (e.g. Used CNC Lathe — Macpower 2018)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <div className="grid gap-3 md:grid-cols-2">
              <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
              <Input placeholder="Machine type (CNC Lathe, Hydraulic Press...)" value={form.machine_type} onChange={(e) => setForm({ ...form, machine_type: e.target.value })} />
              <Input placeholder="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
              <Input placeholder="Model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
              <Input type="number" placeholder="Manufacture year" value={form.manufacture_year} onChange={(e) => setForm({ ...form, manufacture_year: e.target.value })} />
              <Input type="number" placeholder="Quantity available" value={form.quantity_available} onChange={(e) => setForm({ ...form, quantity_available: e.target.value })} />
            </div>
          </CardContent></Card>

          <Card><CardContent className="space-y-3 p-5">
            <h2 className="font-display font-bold">Condition</h2>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((c) => (
                <button key={c.value} type="button" onClick={() => setForm({ ...form, condition: c.value })}
                  className={`rounded-md border px-3 py-1.5 text-sm font-medium ${form.condition === c.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
                  {c.label}
                </button>
              ))}
            </div>
          </CardContent></Card>

          <Card><CardContent className="space-y-3 p-5">
            <h2 className="font-display font-bold">Pricing</h2>
            <Select value={form.price_type} onValueChange={(v) => setForm({ ...form, price_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">Fixed</SelectItem>
                <SelectItem value="negotiable">Negotiable</SelectItem>
                <SelectItem value="on_request">On Request</SelectItem>
              </SelectContent>
            </Select>
            <Input type="number" placeholder="Asking price (₹)" disabled={form.price_type === "on_request"} value={form.asking_price} onChange={(e) => setForm({ ...form, asking_price: e.target.value })} />
          </CardContent></Card>

          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-foreground">Machine Capability &amp; Specs</h2>
                  <p className="text-xs text-muted-foreground">Listings with structured capabilities rank higher in buyer searches.</p>
                </div>
                <span className="rounded-full bg-primary/20 px-2.5 py-0.5 text-xs font-bold text-primary">RANK BOOST</span>
              </div>

              <div>
                <Label className="text-xs font-semibold">Select Machine Category / Type *</Label>
                <Select
                  value={form.machine_type}
                  onValueChange={(v) => {
                    setForm({ ...form, machine_type: v });
                    // Auto-fill template specs for this type
                    const template = MACHINE_SPECS_CONFIG[v];
                    if (template) {
                      const newSpecs = template.map((f) => ({ k: f.key, v: "" }));
                      setSpecs(newSpecs);
                    }
                  }}
                >
                  <SelectTrigger className="bg-background"><SelectValue placeholder="Select Machine Type for Capability Form" /></SelectTrigger>
                  <SelectContent>
                    {COMMON_MACHINE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Dynamic structured spec inputs */}
              {form.machine_type && MACHINE_SPECS_CONFIG[form.machine_type] && (
                <div className="grid gap-3 rounded-lg border border-border bg-card p-3 sm:grid-cols-2">
                  {MACHINE_SPECS_CONFIG[form.machine_type].map((field) => {
                    const existing = specs.find((s) => s.k === field.key)?.v || "";
                    return (
                      <div key={field.key}>
                        <Label className="text-xs">{field.label} {field.unit ? `(${field.unit})` : ""}</Label>
                        {field.type === "select" ? (
                          <Select
                            value={existing}
                            onValueChange={(val) => {
                              const updated = specs.filter((s) => s.k !== field.key);
                              updated.push({ k: field.key, v: val });
                              setSpecs(updated);
                            }}
                          >
                            <SelectTrigger className="mt-1 bg-background"><SelectValue placeholder="Select..." /></SelectTrigger>
                            <SelectContent>
                              {field.options?.map((opt) => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            type={field.type === "number" ? "number" : "text"}
                            placeholder={field.placeholder}
                            value={existing}
                            onChange={(e) => {
                              const updated = specs.filter((s) => s.k !== field.key);
                              updated.push({ k: field.key, v: e.target.value });
                              setSpecs(updated);
                            }}
                            className="mt-1 bg-background"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div>
                <Label className="text-xs font-semibold mb-2 block">Additional Custom Specs</Label>
                {specs.map((s, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <Input placeholder="Spec Label (e.g. Spindle Speed)" value={s.k} onChange={(e) => { const n = [...specs]; n[i].k = e.target.value; setSpecs(n); }} className="bg-background" />
                    <Input placeholder="Value (e.g. 5000 RPM)" value={s.v} onChange={(e) => { const n = [...specs]; n[i].v = e.target.value; setSpecs(n); }} className="bg-background" />
                    <Button type="button" size="icon" variant="ghost" onClick={() => setSpecs(specs.filter((_, idx) => idx !== i))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                <Button type="button" size="sm" variant="outline" onClick={() => setSpecs([...specs, { k: "", v: "" }])} className="bg-background">
                  <Plus className="mr-1 h-4 w-4" /> Add Custom Spec
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card><CardContent className="space-y-3 p-5">
            <h2 className="font-display font-bold">Description & Location</h2>
            <Textarea placeholder="Description (English)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <Textarea placeholder="Description (Kannada) – optional" value={form.description_kn} onChange={(e) => setForm({ ...form, description_kn: e.target.value })} />
            <Select value={form.zone} onValueChange={(v) => setForm({ ...form, zone: v })}>
              <SelectTrigger><SelectValue placeholder="Zone" /></SelectTrigger>
              <SelectContent>{ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}</SelectContent>
            </Select>
          </CardContent></Card>

          <Card><CardContent className="space-y-3 p-5">
            <h2 className="font-display font-bold">Photos</h2>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-dashed border-border bg-card p-6 text-sm text-muted-foreground hover:border-primary/40">
              <Upload className="h-4 w-4" /> Click to upload photos
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const raw = Array.from(e.target.files ?? []);
                  const compressed = await Promise.all(raw.map((f) => compressImageFile(f, { maxWidth: 1200, quality: 0.82 })));
                  setFiles((prev) => [...prev, ...compressed]);
                }}
              />
            </label>
            {files.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {files.map((f, i) => (
                  <div key={i} className="relative aspect-square overflow-hidden rounded-[4px] border border-border bg-muted">
                    <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
                      aria-label="Remove photo"
                      className="absolute right-1.5 top-1.5 grid h-8 w-8 place-items-center rounded-[4px] border border-border bg-surface text-ink hover:bg-muted cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded-[4px] bg-primary px-2 py-0.5 text-[12px] font-semibold text-primary-foreground">Primary</span>}
                  </div>
                ))}
              </div>
            )}
          </CardContent></Card>

          <Button type="submit" size="lg" disabled={saving} className="w-full">{saving ? "Publishing…" : "Publish Listing"}</Button>
        </form>
      </div>
      <Footer />
    </div>
  );
}
