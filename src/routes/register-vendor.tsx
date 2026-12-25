import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { compatibleSupabase } from "@/integrations/supabase/client-compat";
import { toast } from "sonner";
import { useAuth } from "@/lib/use-auth";
import { CheckCircle2, Plus, Trash2, Upload, Image, X, AlertCircle } from "lucide-react";
import { ZONES, useMyVendor } from "@/lib/marketplace";
import { compressImageFile, useFormDraft } from "@/lib/form-utils";

export const Route = createFileRoute("/register-vendor")({
  head: () => ({
    meta: [
      { title: "List Your Business | IndustryResource" },
      {
        name: "description",
        content: "List your industrial workshop in Belagavi on IndustryResource. Free to start with direct WhatsApp enquiries.",
      },
      { property: "og:url", content: "https://www.industryresource.in/register-vendor" },
    ],
    links: [{ rel: "canonical", href: "https://www.industryresource.in/register-vendor" }],
  }),
  component: RegisterVendorPage,
});

const PLANS = [
  {
    name: "free",
    label: "Free",
    price: "₹0",
    features: ["Basic workshop listing", "3 photos", "WhatsApp button", "Verification upon check"],
  },
  {
    name: "premium",
    label: "Premium",
    price: "₹4,000/yr",
    features: ["Full profile", "25 photos", "Priority ranking", "Homepage feature", "Verification upon document check*"],
  },
] as const;

interface Machine { name: string; count: string; brand: string }

const INITIAL_VENDOR_FORM = {
  business_name: "",
  category_id: "",
  zone: "Udyambag",
  phone: "",
  whatsapp: "",
  email: "",
  established_year: "",
  employee_count: "",
  full_address: "",
  description: "",
  description_kn: "",
  subscription_plan: "free" as "free" | "premium",
};

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

function RegisterVendorPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { data: existingVendor, isLoading: checkingVendor } = useMyVendor(user?.id);
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm, clearDraft, hasDraft] = useFormDraft("ir_draft_register_vendor_v1", INITIAL_VENDOR_FORM);
  const [machines, setMachines] = useState<Machine[]>([{ name: "", count: "", brand: "" }]);

  useEffect(() => {
    return () => {
      photoPreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photoPreviews]);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [loading, user, navigate]);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("id,name").eq("is_active", true).order("sort_order");
      return data ?? [];
    },
  });

  const next = () => {
    if (step === 1) {
      const nextErrors: Record<string, string> = {};
      if (!form.business_name.trim()) nextErrors.business_name = "Enter your workshop or business name.";
      if (!form.category_id) nextErrors.category_id = "Select a primary category.";
      if (form.phone.replace(/\D/g, "").length < 10) nextErrors.phone = "Enter a valid 10-digit phone number.";
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) return;
    }
    setStep((s) => Math.min(5, s + 1));
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

  // Photo file selection + client-side compression
  const handlePhotoFiles = async (files: FileList | null) => {
    if (!files) return;
    const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
    const MAX = 10 * 1024 * 1024;
    const maxPhotos = form.subscription_plan === "premium" ? 25 : 3;
    const newFiles: File[] = [];
    const newPreviews: string[] = [];
    for (const rawFile of Array.from(files)) {
      if (!ALLOWED.includes(rawFile.type)) {
        toast.error(`"${rawFile.name}" is not supported (use JPEG, PNG, or WebP)`);
        continue;
      }
      if (rawFile.size > MAX) {
        toast.error(`"${rawFile.name}" exceeds 10 MB`);
        continue;
      }
      if (photoFiles.length + newFiles.length >= maxPhotos) {
        toast.warning(`Selected plan allows up to ${maxPhotos} photos`);
        break;
      }
      const compressed = await compressImageFile(rawFile, { maxWidth: 1200, quality: 0.82 });
      newFiles.push(compressed);
      newPreviews.push(URL.createObjectURL(compressed));
    }
    setPhotoFiles((p) => [...p, ...newFiles]);
    setPhotoPreviews((p) => [...p, ...newPreviews]);
  };

  const removePhoto = (idx: number) => {
    URL.revokeObjectURL(photoPreviews[idx]);
    setPhotoFiles((p) => p.filter((_, i) => i !== idx));
    setPhotoPreviews((p) => p.filter((_, i) => i !== idx));
  };

  const onSubmit = async () => {
    if (!user) return;
    setBusy(true);
    const baseSlug = slugify(form.business_name);
    const slug = baseSlug + "-" + Math.random().toString(36).slice(2, 6);

    // Ensure user has vendor role
    await supabase.from("user_roles").insert({ user_id: user.id, role: "vendor" }).select();

    const machineList = machines.filter((m) => m.name).map((m) => ({
      name: m.name, count: m.count ? parseInt(m.count) : undefined, brand: m.brand || undefined,
    }));

    // Matches live DB schema (no vendors.city column until migration 20260727120000 is applied)
    const { data, error } = await compatibleSupabase.from("vendors").insert({
      user_id: user.id,
      business_name: form.business_name.trim(),
      slug,
      category_id: form.category_id || null,
      zone: form.zone as never,
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim() || form.phone.trim(),
      email: form.email.trim() || null,
      established_year: form.established_year ? parseInt(form.established_year) : null,
      employee_count: form.employee_count.trim() || null,
      full_address: form.full_address.trim() || null,
      description: form.description.trim() || null,
      description_kn: form.description_kn.trim() || null,
      machine_list: machineList,
      subscription_plan: "free",
    }).select("id,slug").maybeSingle();

    if (error) { toast.error(error.message); setBusy(false); return; }

    // Upload photos if any were selected
    if (data?.id && photoFiles.length > 0) {
      for (let i = 0; i < photoFiles.length; i++) {
        const file = photoFiles[i];
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const storagePath = `${data.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("vendor-photos")
          .upload(storagePath, file, { upsert: false });
        if (upErr) { toast.error(`Photo upload failed: ${upErr.message}`); continue; }
        const { data: pub } = supabase.storage.from("vendor-photos").getPublicUrl(storagePath);
        await supabase.from("vendor_photos").insert({
          vendor_id: data.id,
          photo_url: pub.publicUrl,
          is_primary: i === 0,
          sort_order: i,
        });
      }
    }

    setBusy(false);
    clearDraft();
    void qc.invalidateQueries({ queryKey: ["my-vendor"] });
    void qc.invalidateQueries({ queryKey: ["my-vendor-full"] });
    toast.success("Your workshop is listed!");
    if (data?.slug) navigate({ to: "/vendor/$slug", params: { slug: data.slug } });
    else navigate({ to: "/browse" });
  };

  if (loading || checkingVendor) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;

  if (existingVendor) {
    return (
      <div className="flex min-h-screen flex-col bg-page">
        <Navbar />
        <main id="main-content" className="ir-container flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-xl rounded-[6px] border border-border bg-surface p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-[6px] border border-success/25 bg-success-bg text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-primary">
              {existingVendor.business_name} is already listed
            </h1>
            <p className="text-sm text-muted-text">
              Your business profile is live on IndustryResource. You can view your public page, edit your details and machines, or add machines and materials to sell from your dashboard.
            </p>
            <div className="grid gap-2 pt-2 sm:grid-cols-2">
              <Button asChild size="touch" variant="default">
                <Link to="/vendor/$slug" params={{ slug: existingVendor.slug }}>
                  View public profile
                </Link>
              </Button>
              <Button asChild size="touch" variant="outline">
                <Link to="/dashboard">
                  Manage dashboard
                </Link>
              </Button>
              <Button asChild size="touch" variant="outline">
                <Link to="/machines/new">
                  Sell a machine
                </Link>
              </Button>
              <Button asChild size="touch" variant="outline">
                <Link to="/materials/new">
                  Sell material / spares
                </Link>
              </Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <header className="border-b border-[#D8D1C9] bg-[linear-gradient(130deg,#EBE6E0_0%,#F4F1ED_52%,#E8E2DC_100%)]">
        <div className="ir-container py-8">
          <h1 className="font-display text-2xl font-bold text-ink md:text-3xl">List your business</h1>
          <p className="mt-1 text-sm text-muted-text">Reach industrial buyers across Belagavi. Free to start.</p>
        </div>
      </header>

      <main id="main-content" className="container mx-auto max-w-3xl flex-1 px-4 py-6 md:py-10">
        {/* Progress */}
        <div className="mb-6 flex items-center justify-between md:mb-8">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className={`flex items-center ${n < 5 ? "flex-1" : ""}`}>
              <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-[4px] text-sm font-bold sm:h-9 sm:w-9 ${step >= n ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{step > n ? <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" /> : n}</div>
              {n < 5 && <div className={`h-0.5 flex-1 ${step > n ? "bg-primary" : "bg-secondary"}`} />}
            </div>
          ))}
        </div>

        <div className="rounded-[6px] border border-border bg-card p-4 sm:p-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Step 1 · Basic Info</h2>
              <div>
                <Label htmlFor="rv-name">Business name *</Label>
                <Input
                  id="rv-name"
                  value={form.business_name}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, business_name: e.target.value }));
                    if (errors.business_name) setErrors((prev) => ({ ...prev, business_name: "" }));
                  }}
                  aria-invalid={Boolean(errors.business_name)}
                  required
                  className="mt-1"
                />
                {errors.business_name && (
                  <p className="mt-1 flex items-center gap-1 text-[13px] text-danger">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />{errors.business_name}
                  </p>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Category *</Label>
                  <Select value={form.category_id} onValueChange={(v) => { setForm((prev) => ({ ...prev, category_id: v })); if (errors.category_id) setErrors((prev) => ({ ...prev, category_id: "" })); }}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select…" /></SelectTrigger>
                    <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                  {errors.category_id && (
                    <p className="mt-1 flex items-center gap-1 text-[13px] text-danger">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />{errors.category_id}
                    </p>
                  )}
                </div>
                <div>
                  <Label>Zone (Belagavi) *</Label>
                  <Select value={form.zone} onValueChange={(v) => setForm((prev) => ({ ...prev, zone: v }))}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rv-phone">Phone *</Label>
                  <Input
                    id="rv-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, phone: e.target.value }));
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                    }}
                    aria-invalid={Boolean(errors.phone)}
                    required
                    className="mt-1"
                  />
                  {errors.phone && (
                    <p className="mt-1 flex items-center gap-1 text-[13px] text-danger">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />{errors.phone}
                    </p>
                  )}
                </div>
                <div><Label>WhatsApp</Label><Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="Defaults to phone" /></div>
                <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><Label>Established year</Label><Input type="number" value={form.established_year} onChange={(e) => setForm({ ...form, established_year: e.target.value })} /></div>
                <div><Label>Employee count</Label><Input placeholder="e.g. 5-10" value={form.employee_count} onChange={(e) => setForm({ ...form, employee_count: e.target.value })} /></div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Step 2 · Location</h2>
              <div><Label>Full address *</Label><Textarea rows={4} value={form.full_address} onChange={(e) => setForm({ ...form, full_address: e.target.value })} /></div>
              <p className="text-xs text-muted-foreground">Map pin selection coming soon — for now, address is enough.</p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Step 3 · Details</h2>
              <div><Label>Description (English)</Label><Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><Label>Description (ಕನ್ನಡ)</Label><Textarea rows={4} value={form.description_kn} onChange={(e) => setForm({ ...form, description_kn: e.target.value })} /></div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label>Machines</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => setMachines([...machines, { name: "", count: "", brand: "" }])}><Plus className="mr-1 h-3.5 w-3.5" />Add</Button>
                </div>
                <div className="space-y-2">
                  {machines.map((m, i) => (
                    <div key={i} className="grid gap-2 rounded-md border border-border p-2 md:grid-cols-[2fr_1fr_1fr_auto]">
                      <Input placeholder="Machine name" value={m.name} onChange={(e) => { const c = [...machines]; c[i].name = e.target.value; setMachines(c); }} />
                      <Input placeholder="Count" value={m.count} onChange={(e) => { const c = [...machines]; c[i].count = e.target.value; setMachines(c); }} />
                      <Input placeholder="Brand" value={m.brand} onChange={(e) => { const c = [...machines]; c[i].brand = e.target.value; setMachines(c); }} />
                      <Button type="button" variant="ghost" size="icon" onClick={() => setMachines(machines.filter((_, idx) => idx !== i))}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Step 4 · Choose Plan</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {PLANS.map((p) => (
                  <button key={p.name} type="button" onClick={() => setForm({ ...form, subscription_plan: p.name as never })}
                    className={`rounded-lg border-2 p-4 text-left transition ${form.subscription_plan === p.name ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"}`}>
                    <div className="flex items-center justify-between">
                      <div className="font-display text-lg font-bold capitalize">{p.name}</div>
                      <div className="font-bold">{p.price}</div>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {p.features.map((f) => <li key={f}>· {f}</li>)}
                    </ul>
                  </button>
                ))}
              </div>
              <p className="rounded-[4px] border border-premium/25 bg-premium-bg p-3 text-[13px] text-premium">
                * Verified status is awarded separately after checking business details. Your listing will start as Free until online plan payment is activated.
              </p>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold">Step 5 · Photos <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
              <p className="text-sm text-muted-foreground">Upload up to 3 photos of your workshop, machines, or work samples. You can add more later from your dashboard.</p>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => handlePhotoFiles(e.target.files)}
              />

              {photoFiles.length === 0 ? (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="group flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-card p-12 text-center transition hover:border-primary/50 hover:bg-primary/5"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted group-hover:bg-primary/10 transition">
                    <Image className="h-7 w-7 text-muted-foreground/50 group-hover:text-primary/60" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Click to add photos</p>
                    <p className="mt-1 text-sm text-muted-foreground">JPEG, PNG or WebP · Max 5 MB each · Up to 3 photos</p>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                    <Upload className="h-4 w-4" /> Choose Photos
                  </span>
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-3 grid-cols-3">
                    {photoPreviews.map((src, idx) => (
                      <div key={idx} className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted">
                        <img src={src} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">Primary</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {photoFiles.length < 3 && (
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border bg-card text-muted-foreground transition hover:border-primary/50 hover:text-primary"
                      >
                        <Upload className="h-5 w-5" />
                        <span className="text-xs">Add more</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">First photo will be your cover image. You can rearrange from your dashboard.</p>
                </div>
              )}
            </div>
          )}

          <div className="mt-6 flex justify-between">
            <Button variant="outline" onClick={back} disabled={step === 1}>Back</Button>
            {step < 5 ? (
              <Button onClick={next} size="touch">Next</Button>
            ) : (
              <div className="flex items-center gap-3">
                {hasDraft && (
                  <button type="button" onClick={clearDraft} className="text-[13px] font-medium text-link hover:underline cursor-pointer">
                    Clear draft
                  </button>
                )}
                <Button onClick={onSubmit} size="touch" loading={busy}>{busy ? "Submitting…" : "Submit listing"}</Button>
              </div>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Need help? <Link to="/" className="text-primary hover:underline">Contact us</Link>
        </p>
      </main>
      <Footer />
    </div>
  );
}
