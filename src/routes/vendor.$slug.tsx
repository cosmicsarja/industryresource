import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getCategoryArtwork } from "@/lib/category-artwork";
import { VendorCard, type VendorCardData } from "@/components/vendor-card";
import { FeaturedBadge, VerifiedBadge, ZoneBadge, StarRating } from "@/components/badges";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { EmptyState, ErrorState } from "@/components/feedback-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/lib/i18n";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { compatibleSupabase } from "@/integrations/supabase/client-compat";
import { toast } from "sonner";
import {
  Phone,
  Mail,
  MapPin,
  Globe,
  Calendar,
  Users,
  ShieldCheck,
  Clock,
  Award,
  Share2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  CheckCircle2,
  Star,
  Copy,
  FilePlus2,
  Camera,
  ChevronDown,
  ChevronUp,
  Flag,
} from "lucide-react";

const SITE_URL = "https://www.industryresource.in";

/**
 * Enable after applying supabase/migrations/20260701120000_olx_indiamart_features.sql
 * to avoid 404 console errors for unapplied vendor_catalog_items / classified_listings tables.
 */
const ENABLE_EXTENDED_VENDOR_TABLES = false;

export const Route = createFileRoute("/vendor/$slug")({
  head: ({ params }) => {
    const readable = params.slug
      .split("-")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    const canonical = `${SITE_URL}/vendor/${params.slug}`;
    return {
      meta: [
        { title: `${readable} — Industrial Workshop in Belagavi | IndustryResource` },
        {
          name: "description",
          content: `View machine capabilities, contact details, and workshop profile for ${readable} on IndustryResource.`,
        },
        { property: "og:title", content: `${readable} | IndustryResource` },
        { property: "og:url", content: canonical },
        { property: "og:type", content: "website" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: VendorPage,
});

interface MachineItem {
  name?: string;
  count?: number | string;
  brand?: string;
  capacity?: string;
}

interface CatalogItem {
  id: string;
  title: string;
  description?: string;
  category?: string;
  price_type: string;
  price?: number;
  price_max?: number;
  price_unit?: string;
  min_order?: string;
  lead_time?: string;
  photo_url?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

function formatWorkingHours(wh: unknown): { day: string; hours: string }[] {
  if (!wh) return [];
  if (typeof wh === "string" && wh.trim()) {
    return [{ day: "Hours", hours: wh.trim() }];
  }
  if (typeof wh === "object" && !Array.isArray(wh)) {
    return Object.entries(wh as Record<string, unknown>)
      .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== "")
      .map(([day, val]) => ({
        day: day.charAt(0).toUpperCase() + day.slice(1),
        hours: typeof val === "string" ? val : JSON.stringify(val),
      }));
  }
  return [];
}

function VendorPage() {
  const { slug } = Route.useParams();
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const qc = useQueryClient();
  const enquiryRef = useRef<HTMLDivElement>(null);

  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const {
    data: vendor,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["vendor", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendors")
        .select("*, category:categories(id,name,name_kn,slug)")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: photos = [] } = useQuery({
    enabled: !!vendor?.id,
    queryKey: ["vendor-photos", vendor?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("vendor_photos")
        .select("*")
        .eq("vendor_id", vendor!.id)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      return data ?? [];
    },
  });

  const { data: reviews = [] } = useQuery({
    enabled: !!vendor?.id,
    queryKey: ["reviews", vendor?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("reviews")
        .select("*, customer:profiles(full_name)")
        .eq("vendor_id", vendor!.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const { data: catalogItems = [] } = useQuery({
    enabled: ENABLE_EXTENDED_VENDOR_TABLES && !!vendor?.id,
    queryKey: ["vendor-catalog", vendor?.id],
    queryFn: async () => {
      const { data } = await db
        .from("vendor_catalog_items")
        .select("*")
        .eq("vendor_id", vendor!.id)
        .eq("is_active", true)
        .order("sort_order")
        .order("created_at", { ascending: false });
      return (data ?? []) as CatalogItem[];
    },
  });

  const { data: classifiedListings = [] } = useQuery({
    enabled: ENABLE_EXTENDED_VENDOR_TABLES && !!vendor?.id,
    queryKey: ["vendor-listings", vendor?.id],
    queryFn: async () => {
      const { data } = await db
        .from("classified_listings")
        .select("id,listing_type,title,price_type,price,price_unit,is_urgent,created_at,photo_urls")
        .eq("vendor_id", vendor!.id)
        .eq("is_active", true)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(6);
      return (data ?? []) as Record<string, unknown>[];
    },
  });

  // Similar workshops (same category first, fallback same zone)
  const { data: similarVendors = [] } = useQuery({
    enabled: !!vendor?.id,
    queryKey: ["similar-vendors", vendor?.id, vendor?.category_id, vendor?.zone],
    queryFn: async () => {
      let query = supabase
        .from("vendors")
        .select(
          "id,slug,business_name,description,zone,subscription_plan,is_verified,is_featured,rating_avg,rating_count,phone,whatsapp,machine_list,category:categories(name,slug)",
        )
        .eq("is_active", true)
        .neq("id", vendor!.id)
        .limit(3);

      if (vendor!.category_id) {
        query = query.eq("category_id", vendor!.category_id);
      } else if (vendor!.zone) {
        query = query.eq("zone", vendor!.zone);
      }

      const { data } = await query;
      let rows = (data ?? []) as unknown as VendorCardData[];

      if (rows.length < 3 && vendor!.zone) {
        const excludeIds = [vendor!.id, ...rows.map((r) => r.id)];
        const { data: extra } = await supabase
          .from("vendors")
          .select(
            "id,slug,business_name,description,zone,subscription_plan,is_verified,is_featured,rating_avg,rating_count,phone,whatsapp,machine_list,category:categories(name,slug)",
          )
          .eq("is_active", true)
          .eq("zone", vendor!.zone)
          .not("id", "in", `(${excludeIds.join(",")})`)
          .limit(3 - rows.length);
        rows = [...rows, ...((extra ?? []) as unknown as VendorCardData[])];
      }

      return rows;
    },
  });

  const similarIds = similarVendors.map((v) => v.id);
  const { data: similarPhotos = {} } = useQuery({
    enabled: similarIds.length > 0,
    queryKey: ["similar-vendor-photos", similarIds],
    queryFn: async () => {
      const { data } = await supabase
        .from("vendor_photos")
        .select("vendor_id,photo_url,is_primary,sort_order")
        .in("vendor_id", similarIds)
        .order("is_primary", { ascending: false })
        .order("sort_order");
      const map: Record<string, string> = {};
      for (const p of data ?? []) {
        if (!map[p.vendor_id] || p.is_primary) map[p.vendor_id] = p.photo_url;
      }
      return map;
    },
  });

  // Log profile view once per vendor
  useEffect(() => {
    if (!vendor?.id) return;
    void supabase.from("analytics_events").insert({ vendor_id: vendor.id, event_type: "profile_view" });
  }, [vendor?.id]);

  // Update browser title with exact vendor name once loaded
  useEffect(() => {
    if (!vendor) return;
    const parts = [vendor.business_name];
    if (vendor.category?.name) parts.push(vendor.category.name);
    if (vendor.zone) parts.push(`${vendor.zone}, Belagavi`);
    document.title = `${parts.join(" — ")} | IndustryResource`;
  }, [vendor]);

  const machines: MachineItem[] = useMemo(() => {
    if (!vendor || !Array.isArray(vendor.machine_list)) return [];
    return (vendor.machine_list as MachineItem[]).filter((m) => m && typeof m.name === "string" && m.name.trim());
  }, [vendor]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-page">
        <Navbar />
        <main className="ir-container flex-1 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-4 w-64 rounded-[4px] bg-border" />
            <div className="h-40 rounded-[6px] border border-border bg-surface" />
            <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
              <div className="space-y-4">
                <div className="h-64 rounded-[6px] border border-border bg-surface" />
                <div className="h-48 rounded-[6px] border border-border bg-surface" />
              </div>
              <div className="h-96 rounded-[6px] border border-border bg-surface" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-screen flex-col bg-page">
        <Navbar />
        <main className="ir-container flex-1 py-12">
          <ErrorState
            title="Couldn't load workshop profile"
            description="Something went wrong while fetching this listing."
            onRetry={() => refetch()}
          />
        </main>
        <Footer />
      </div>
    );
  }

  if (!vendor) throw notFound();

  const city = (vendor as Record<string, unknown>).city
    ? String((vendor as Record<string, unknown>).city)
    : "Belagavi";
  const gst = (vendor as Record<string, unknown>).gst_number
    ? String((vendor as Record<string, unknown>).gst_number)
    : null;
  const businessType = (vendor as Record<string, unknown>).business_type
    ? String((vendor as Record<string, unknown>).business_type).replace(/_/g, " ")
    : null;
  const annualTurnover = (vendor as Record<string, unknown>).annual_turnover
    ? String((vendor as Record<string, unknown>).annual_turnover)
    : null;
  const prodCapacity = (vendor as Record<string, unknown>).production_capacity
    ? String((vendor as Record<string, unknown>).production_capacity)
    : null;
  const responseTime = (vendor as Record<string, unknown>).response_time_hrs as number | null | undefined;
  const isOwner = Boolean(user?.id && vendor.user_id === user.id);
  const showFeatured = Boolean(
    vendor.is_featured || vendor.subscription_plan === "premium" || vendor.subscription_plan === "gold",
  );
  const yearsInBusiness =
    vendor.established_year && vendor.established_year > 1900
      ? new Date().getFullYear() - vendor.established_year
      : null;
  const workingHours = formatWorkingHours(vendor.working_hours);
  const certifications = Array.isArray(vendor.certifications) ? vendor.certifications.filter(Boolean) : [];
  const hasMachineBrand = machines.some((m) => Boolean(m.brand || m.capacity));
  const hasMachineCount = machines.some((m) => m.count !== undefined && m.count !== null && String(m.count).trim() !== "");

  const primaryPhoto = photos[activePhoto]?.photo_url ?? photos[0]?.photo_url ?? null;
  const artwork = getCategoryArtwork({
    categorySlug: vendor.category?.slug,
    categoryName: vendor.category?.name,
    machineList: machines,
    description: vendor.description,
  });
  const contactPhone = vendor.whatsapp || vendor.phone;
  const pageUrl = `${SITE_URL}/vendor/${vendor.slug}`;
  const waMessage = `Hi ${vendor.business_name}, I found your workshop profile on IndustryResource (${pageUrl}) and would like to enquire about your services.`;

  const scrollToEnquiry = () => {
    enquiryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const firstInput = enquiryRef.current?.querySelector("input");
    if (firstInput) setTimeout(() => firstInput.focus(), 350);
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : pageUrl;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: vendor.business_name, url: shareUrl });
        return;
      } catch {
        // user cancelled share dialog
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Profile link copied");
    }
  };

  const copyPhone = async () => {
    if (!vendor.phone || typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(vendor.phone);
    toast.success("Phone number copied");
  };

  // Structured data (real fields only)
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        name: vendor.business_name,
        url: pageUrl,
        ...(vendor.description ? { description: vendor.description } : {}),
        ...(vendor.phone ? { telephone: vendor.phone } : {}),
        ...(vendor.email ? { email: vendor.email } : {}),
        ...(vendor.website ? { sameAs: vendor.website } : {}),
        address: {
          "@type": "PostalAddress",
          ...(vendor.full_address ? { streetAddress: vendor.full_address } : {}),
          addressLocality: vendor.zone ? `${vendor.zone}, ${city}` : city,
          addressRegion: "Karnataka",
          addressCountry: "IN",
        },
        ...(vendor.rating_count > 0 && Number(vendor.rating_avg) > 0
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(vendor.rating_avg),
                reviewCount: vendor.rating_count,
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Workshops", item: `${SITE_URL}/browse` },
          ...(vendor.category?.name
            ? [
                {
                  "@type": "ListItem",
                  position: 3,
                  name: vendor.category.name,
                  item: `${SITE_URL}/browse?category=${vendor.category.slug}`,
                },
              ]
            : []),
          {
            "@type": "ListItem",
            position: vendor.category?.name ? 4 : 3,
            name: vendor.business_name,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  // Quick spec summary rows (real populated fields only)
  const quickFacts = [
    vendor.category?.name ? { label: "Category", value: vendor.category.name } : null,
    vendor.zone ? { label: "Industrial zone", value: `${vendor.zone}, ${city}` } : null,
    machines.length > 0 ? { label: "Machines listed", value: `${machines.length} machine${machines.length === 1 ? "" : "s"}` } : null,
    vendor.employee_count ? { label: "Team size", value: vendor.employee_count } : null,
    vendor.established_year ? { label: "Established", value: String(vendor.established_year) } : null,
    businessType ? { label: "Business type", value: businessType } : null,
    annualTurnover ? { label: "Annual turnover", value: annualTurnover } : null,
    prodCapacity ? { label: "Capacity", value: prodCapacity } : null,
    gst ? { label: "GST number", value: gst } : null,
    responseTime ? { label: "Response time", value: responseTime < 24 ? `${responseTime}h` : "1 day" } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const hasExtendedTabs = catalogItems.length > 0 || classifiedListings.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />

      {/* JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main id="main-content" className="ir-container flex-1 py-5 pb-36 md:py-7 md:pb-12">
        {/* ─── BREADCRUMBS ────────────────────────────────────────────────── */}
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Workshops", to: "/browse" },
            ...(vendor.category?.name
              ? [{ label: vendor.category.name, to: "/browse", search: { category: vendor.category.slug } }]
              : []),
            { label: vendor.business_name },
          ]}
        />

        {/* ─── PROFILE HEADER CARD ────────────────────────────────────────── */}
        <section className="mt-4 rounded-[6px] border border-border bg-surface p-4 sm:p-5 md:p-6">
          <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3 sm:gap-4 min-w-0">
              {/* Thumbnail / Trade illustration */}
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-[4px] border border-border bg-muted sm:h-20 sm:w-32">
                {primaryPhoto ? (
                  <img
                    src={primaryPhoto}
                    alt={vendor.business_name}
                    width={128}
                    height={80}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={artwork.src}
                    alt={`${artwork.label} illustration`}
                    width={128}
                    height={80}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                {/* Badges row — real flags only */}
                {(vendor.is_verified || showFeatured || vendor.zone || gst || (yearsInBusiness && yearsInBusiness > 0)) && (
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    {vendor.is_verified && <VerifiedBadge />}
                    {showFeatured && <FeaturedBadge />}
                    <ZoneBadge zone={vendor.zone} />
                    {gst && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-success/25 bg-success-bg px-2 py-0.5 text-[13px] font-semibold text-success">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        GST listed
                      </span>
                    )}
                    {yearsInBusiness && yearsInBusiness > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-page px-2 py-0.5 text-[13px] font-medium text-ink">
                        <Award className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        {yearsInBusiness}+ yrs
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <h1 className="font-display text-[22px] font-bold leading-tight text-primary sm:text-[26px] md:text-[32px]">
                    {vendor.business_name}
                  </h1>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 shrink-0 sm:hidden"
                    onClick={handleShare}
                    aria-label="Share profile"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-text">
                  {vendor.category?.name && (
                    <Link
                      to="/browse"
                      search={{ category: vendor.category.slug } as never}
                      className="font-medium text-link hover:underline"
                    >
                      {lang === "kn" && vendor.category.name_kn ? vendor.category.name_kn : vendor.category.name}
                    </Link>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {vendor.zone ? `${vendor.zone}, ${city}` : city}
                  </span>
                  {vendor.employee_count && (
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {vendor.employee_count} team
                    </span>
                  )}
                  <StarRating value={Number(vendor.rating_avg) || 0} count={vendor.rating_count} size="md" />
                </div>

                {/* Quick machine tags (first 3 from real machine_list) */}
                {machines.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {machines.slice(0, 4).map((m, i) => (
                      <span
                        key={`${m.name}-${i}`}
                        className="rounded-[4px] border border-border bg-page px-2 py-0.5 text-[13px] font-medium text-ink"
                      >
                        {m.name}
                      </span>
                    ))}
                    {machines.length > 4 && (
                      <span className="rounded-[4px] border border-border bg-page px-2 py-0.5 text-[13px] text-muted-text">
                        +{machines.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Header actions (desktop & tablet) */}
            <div className="hidden flex-wrap items-center gap-2 sm:flex lg:shrink-0 lg:flex-nowrap">
              <WhatsAppButton
                phone={contactPhone}
                vendorId={vendor.id}
                vendorName={vendor.business_name}
                pageContext={vendor.zone ? `${vendor.category?.name ?? "Workshop"} in ${vendor.zone}` : "Workshop profile"}
                message={waMessage}
                label={t("whatsapp")}
                size="touch"
              />
              {vendor.phone && (
                <Button asChild variant="outline" size="touch">
                  <a href={`tel:${vendor.phone}`}>
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {t("call")}
                  </a>
                </Button>
              )}
              <Button type="button" variant="action" size="touch" onClick={scrollToEnquiry}>
                Get quote
              </Button>
              <Button type="button" variant="outline" size="icon" className="h-11 w-11" onClick={handleShare} aria-label="Share profile">
                <Share2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>

        {/* ─── MAIN TWO-COLUMN LAYOUT ─────────────────────────────────────── */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          {/* LEFT / MAIN COLUMN */}
          <div className="min-w-0 space-y-6">
            {/* Photo gallery OR compact honest placeholder */}
            <section className="overflow-hidden rounded-[6px] border border-border bg-surface">
              {photos.length > 0 && primaryPhoto ? (
                <>
                  <div className="relative aspect-[16/10] bg-muted">
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="block h-full w-full cursor-pointer"
                      aria-label="Expand photo"
                    >
                      <img
                        src={primaryPhoto}
                        alt={photos[activePhoto]?.caption || `${vendor.business_name} workshop photo`}
                        className="h-full w-full object-cover"
                        width={960}
                        height={600}
                      />
                    </button>
                    {photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActivePhoto((p) => (p - 1 + photos.length) % photos.length)}
                          className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-[4px] border border-border bg-surface text-ink hover:bg-page"
                          aria-label="Previous photo"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
                          className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-[4px] border border-border bg-surface text-ink hover:bg-page"
                          aria-label="Next photo"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                        <span className="absolute bottom-3 right-3 rounded-[4px] bg-ink/80 px-2 py-0.5 text-[13px] font-medium text-white tabular-nums">
                          {activePhoto + 1} / {photos.length}
                        </span>
                      </>
                    )}
                  </div>
                  {photos.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto border-t border-border p-3">
                      {photos.map((p, i) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setActivePhoto(i)}
                          className={`h-16 w-24 shrink-0 overflow-hidden rounded-[4px] border-2 cursor-pointer ${
                            i === activePhoto ? "border-primary" : "border-border hover:border-input-border"
                          }`}
                          aria-label={`View photo ${i + 1}`}
                        >
                          <img src={p.photo_url} alt={p.caption || ""} className="h-full w-full object-cover" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="grid sm:grid-cols-[240px_1fr] items-center bg-surface">
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-muted sm:border-b-0 sm:border-r">
                    <img
                      src={artwork.src}
                      alt={`${artwork.label} illustration`}
                      width={480}
                      height={300}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-semibold text-ink">{artwork.label} illustration</p>
                      <p className="mt-0.5 text-sm text-muted-text">
                        No workshop photos uploaded yet. Showing trade illustration matching this vendor&apos;s work.
                      </p>
                    </div>
                    {isOwner && (
                      <Button asChild size="touch" variant="outline" className="shrink-0">
                        <Link to="/dashboard">
                          <Camera className="h-4 w-4" aria-hidden="true" />
                          Upload photos
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* About */}
            <section id="about" className="rounded-[6px] border border-border bg-surface p-5 md:p-6">
              <h2 className="font-display text-[22px] font-bold text-primary">About {vendor.business_name}</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink">
                {lang === "kn" && vendor.description_kn
                  ? vendor.description_kn
                  : vendor.description || "This workshop has not added a description yet. Contact them directly on WhatsApp or phone for capabilities and lead times."}
              </p>

              {/* Certifications (only when real rows exist) */}
              {certifications.length > 0 && (
                <div className="mt-5 border-t border-border pt-4">
                  <h3 className="text-sm font-semibold text-ink">Certifications</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {certifications.map((cert: string) => (
                      <span
                        key={cert}
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-success/25 bg-success-bg px-2.5 py-1 text-[13px] font-semibold text-success"
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* SIGNATURE ELEMENT: Full Machine Capabilities Spec Plate */}
            <section id="capabilities" className="rounded-[6px] border border-border bg-surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-page px-5 py-4">
                <div>
                  <h2 className="font-display text-[22px] font-bold text-primary">Machine capabilities</h2>
                  <p className="text-sm text-muted-text">
                    {machines.length > 0
                      ? `${machines.length} listed machine${machines.length === 1 ? "" : "s"} & workshop equipment`
                      : "Listed directly from workshop profile"}
                  </p>
                </div>
                <Button type="button" variant="action" size="sm" onClick={scrollToEnquiry}>
                  Get quote
                </Button>
              </div>

              {machines.length === 0 ? (
                <div className="p-6 text-sm text-muted-text">
                  Machine list not added yet. Message {vendor.business_name} on WhatsApp to confirm available machines and job capacity.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-border bg-surface text-[13px] font-semibold text-muted-text">
                      <tr>
                        <th className="w-12 px-5 py-2.5">#</th>
                        <th className="px-4 py-2.5">Machine / equipment</th>
                        {hasMachineBrand && <th className="px-4 py-2.5">Brand / capacity</th>}
                        {hasMachineCount && <th className="px-5 py-2.5 text-right">Quantity</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {machines.map((m, idx) => (
                        <tr key={`${m.name}-${idx}`} className={idx % 2 === 1 ? "bg-page/60" : "bg-surface"}>
                          <td className="px-5 py-3 text-[13px] font-semibold text-muted-text tabular-nums">
                            {String(idx + 1).padStart(2, "0")}
                          </td>
                          <td className="px-4 py-3 font-semibold text-ink">{m.name}</td>
                          {hasMachineBrand && (
                            <td className="px-4 py-3 text-muted-text">
                              {[m.brand, m.capacity].filter(Boolean).join(" · ") || "—"}
                            </td>
                          )}
                          {hasMachineCount && (
                            <td className="px-5 py-3 text-right font-semibold text-ink tabular-nums">
                              {m.count ?? "—"}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Business profile table (real populated fields only) */}
            {quickFacts.length > 0 && (
              <section id="details" className="rounded-[6px] border border-border bg-surface overflow-hidden">
                <div className="border-b border-border bg-page px-5 py-4">
                  <h2 className="font-display text-[22px] font-bold text-primary">Business details</h2>
                </div>
                <dl className="divide-y divide-border">
                  {quickFacts.map((fact) => (
                    <div key={fact.label} className="grid gap-1 px-5 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                      <dt className="text-sm font-medium text-muted-text">{fact.label}</dt>
                      <dd className="text-sm font-semibold text-ink">{fact.value}</dd>
                    </div>
                  ))}
                  {vendor.website && (
                    <div className="grid gap-1 px-5 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                      <dt className="text-sm font-medium text-muted-text">Website</dt>
                      <dd className="text-sm">
                        <a
                          href={vendor.website.startsWith("http") ? vendor.website : `https://${vendor.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-link hover:underline"
                        >
                          {vendor.website}
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </dd>
                    </div>
                  )}
                  {workingHours.length > 0 && (
                    <div className="grid gap-1 px-5 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                      <dt className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-text">
                        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Working hours
                      </dt>
                      <dd className="space-y-1 text-sm text-ink">
                        {workingHours.map((wh) => (
                          <div key={wh.day} className="flex justify-between gap-4 max-w-sm">
                            <span className="text-muted-text">{wh.day}</span>
                            <span className="font-semibold tabular-nums">{wh.hours}</span>
                          </div>
                        ))}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>
            )}

            {/* Extended Catalog & Listings (only shown when real records exist) */}
            {hasExtendedTabs && (
              <>
                {catalogItems.length > 0 && (
                  <section className="rounded-[6px] border border-border bg-surface p-5 md:p-6">
                    <h2 className="font-display text-[22px] font-bold text-primary">Catalog &amp; services</h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {catalogItems.map((item) => (
                        <CatalogCard key={item.id} item={item} vendorPhone={contactPhone} vendorName={vendor.business_name} />
                      ))}
                    </div>
                  </section>
                )}

                {classifiedListings.length > 0 && (
                  <section className="rounded-[6px] border border-border bg-surface p-5 md:p-6">
                    <h2 className="font-display text-[22px] font-bold text-primary">Active classifieds</h2>
                    <div className="mt-4 divide-y divide-border rounded-[4px] border border-border">
                      {classifiedListings.map((l) => (
                        <Link
                          key={String(l.id)}
                          to="/listings/$id"
                          params={{ id: String(l.id) }}
                          className="flex items-center justify-between gap-4 p-3.5 hover:bg-page"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-ink line-clamp-1">{String(l.title)}</p>
                            <p className="text-[13px] text-muted-text capitalize">
                              {String(l.listing_type ?? "").replace(/_/g, " ")}
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted-text" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* Location & Map */}
            <VendorMap
              address={vendor.full_address}
              zone={vendor.zone}
              city={city}
              businessName={vendor.business_name}
            />

            {/* Reviews */}
            <section id="reviews" className="rounded-[6px] border border-border bg-surface p-5 md:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-[22px] font-bold text-primary">
                    Reviews {reviews.length > 0 ? `(${reviews.length})` : ""}
                  </h2>
                  {vendor.rating_count > 0 && (
                    <div className="mt-1">
                      <StarRating value={Number(vendor.rating_avg) || 0} count={vendor.rating_count} size="md" />
                    </div>
                  )}
                </div>
              </div>

              <AddReviewForm
                vendorId={vendor.id}
                isSignedIn={Boolean(user)}
                onReviewed={() => {
                  qc.invalidateQueries({ queryKey: ["reviews", vendor.id] });
                  qc.invalidateQueries({ queryKey: ["vendor", slug] });
                }}
              />

              {reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No reviews yet"
                  description="Reviews appear only when buyers share real feedback after working with this workshop."
                  className="py-8"
                />
              ) : (
                <div className="divide-y divide-border rounded-[4px] border border-border">
                  {reviews.map((r: Record<string, unknown>) => {
                    const customer = r.customer as { full_name?: string } | null;
                    return (
                      <article key={String(r.id)} className="space-y-2 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-ink">{customer?.full_name || "Buyer"}</p>
                            {Boolean(r.job_type) && (
                              <p className="text-[13px] text-muted-text">Job: {String(r.job_type)}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <StarRating value={Number(r.rating) || 0} showEmpty />
                            <ReportReviewButton reviewId={String(r.id)} isSignedIn={Boolean(user)} />
                          </div>
                        </div>
                        {Boolean(r.title) && <h3 className="font-semibold text-ink">{String(r.title)}</h3>}
                        {Boolean(r.body) && <p className="text-sm text-muted-text">{String(r.body)}</p>}
                        {Boolean(r.vendor_reply) && (
                          <div className="mt-2 rounded-[4px] border-l-2 border-primary bg-page p-3 text-sm">
                            <p className="font-semibold text-primary">Workshop reply</p>
                            <p className="mt-0.5 text-ink">{String(r.vendor_reply)}</p>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT / STICKY CONTACT SIDEBAR */}
          <aside className="space-y-5">
            <div ref={enquiryRef} className="space-y-5 lg:sticky lg:top-[164px]">
              {/* Direct Contact Card */}
              <div className="rounded-[6px] border border-border bg-surface p-5">
                <h2 className="font-display text-lg font-bold text-primary">Contact workshop</h2>
                <p className="mt-0.5 text-sm text-muted-text">{vendor.business_name}</p>

                <div className="mt-4 space-y-2.5 text-sm">
                  {vendor.phone && (
                    <div className="flex items-center justify-between gap-2 rounded-[4px] border border-border bg-page px-3 py-2">
                      <a
                        href={`tel:${vendor.phone}`}
                        className="inline-flex items-center gap-2 font-semibold text-ink hover:text-primary tabular-nums"
                      >
                        <Phone className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                        {vendor.phone}
                      </a>
                      <button
                        type="button"
                        onClick={copyPhone}
                        className="inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[13px] font-medium text-link hover:bg-surface cursor-pointer"
                        aria-label="Copy phone number"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </button>
                    </div>
                  )}
                  {vendor.email && (
                    <a
                      href={`mailto:${vendor.email}`}
                      className="flex items-center gap-2 rounded-[4px] border border-border bg-page px-3 py-2 text-ink hover:border-primary break-all"
                    >
                      <Mail className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                      <span className="text-[13px] font-medium">{vendor.email}</span>
                    </a>
                  )}
                  {vendor.zone && (
                    <div className="flex items-center gap-2 px-1 text-[13px] text-muted-text">
                      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {vendor.zone}, {city}, Karnataka
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid gap-2">
                  <WhatsAppButton
                    phone={contactPhone}
                    vendorId={vendor.id}
                    vendorName={vendor.business_name}
                    message={waMessage}
                    label="Chat on WhatsApp"
                    size="touch"
                    className="w-full"
                  />
                  {vendor.phone && (
                    <Button asChild variant="outline" size="touch" className="w-full">
                      <a href={`tel:${vendor.phone}`}>
                        <Phone className="h-4 w-4" aria-hidden="true" />
                        Call workshop
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              {/* Send Enquiry / Get Quote Form */}
              <EnquiryForm vendorId={vendor.id} userId={user?.id} vendorName={vendor.business_name} />

              {/* Alternative CTA */}
              <div className="rounded-[6px] border border-border bg-surface p-4 text-sm">
                <p className="font-semibold text-ink">Need quotes from multiple workshops?</p>
                <p className="mt-1 text-[13px] text-muted-text">
                  Post your requirement once so matching workshops in Belagavi can respond.
                </p>
                <Button asChild variant="outline" size="touch" className="mt-3 w-full">
                  <Link to="/post-requirement">
                    <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                    Post a requirement
                  </Link>
                </Button>
              </div>
            </div>
          </aside>
        </div>

        {/* ─── SIMILAR WORKSHOPS ──────────────────────────────────────────── */}
        {similarVendors.length > 0 && (
          <section className="mt-10 border-t border-border pt-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-[22px] font-bold text-primary">Similar workshops</h2>
                <p className="text-sm text-muted-text">
                  Other listed workshops in {vendor.category?.name ?? vendor.zone ?? "Belagavi"}
                </p>
              </div>
              <Link
                to="/browse"
                search={(vendor.category?.slug ? { category: vendor.category.slug } : { zone: vendor.zone }) as never}
                className="text-sm font-semibold text-link hover:underline"
              >
                View all →
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {similarVendors.map((sv) => (
                <VendorCard key={sv.id} v={{ ...sv, primary_photo: similarPhotos[sv.id] ?? null }} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* ─── STICKY MOBILE WHATSAPP + CALL BAR (above mobile bottom nav) ── */}
      <div
        className="fixed inset-x-0 z-30 border-t border-border bg-surface px-4 py-2.5 ir-overlay-shadow md:hidden"
        style={{ bottom: "calc(var(--mobile-nav-height) + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="grid grid-cols-2 gap-2">
          <WhatsAppButton
            phone={contactPhone}
            vendorId={vendor.id}
            vendorName={vendor.business_name}
            message={waMessage}
            label="WhatsApp"
            size="touch"
            className="w-full"
          />
          {vendor.phone ? (
            <Button asChild variant="outline" size="touch" className="w-full">
              <a href={`tel:${vendor.phone}`}>
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call
              </a>
            </Button>
          ) : (
            <Button type="button" variant="action" size="touch" className="w-full" onClick={scrollToEnquiry}>
              Get quote
            </Button>
          )}
        </div>
      </div>

      {/* Lightbox dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl p-2 sm:p-4">
          <DialogTitle className="sr-only">{vendor.business_name} photo</DialogTitle>
          {primaryPhoto && (
            <img
              src={primaryPhoto}
              alt={photos[activePhoto]?.caption || vendor.business_name}
              className="max-h-[75vh] w-full rounded-[4px] object-contain bg-page"
            />
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}

// ─── Map Component ────────────────────────────────────────────────────────────

function VendorMap({
  address,
  zone,
  city = "Belagavi",
  businessName,
}: {
  address?: string | null;
  zone?: string | null;
  city?: string;
  businessName: string;
}) {
  const query = encodeURIComponent(
    address ? `${address}, ${city}, Karnataka` : zone ? `${zone}, ${city}, Karnataka` : `${city}, Karnataka`,
  );
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
  const embedUrl = `https://maps.google.com/maps?q=${query}&output=embed&z=15&hl=en`;

  return (
    <section id="location" className="overflow-hidden rounded-[6px] border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-page px-5 py-4">
        <div>
          <h2 className="font-display text-[22px] font-bold text-primary">Location</h2>
          <p className="text-sm text-muted-text">
            {address ? address : zone ? `${zone}, ${city}, Karnataka` : `${city}, Karnataka`}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
            <Globe className="h-4 w-4" aria-hidden="true" />
            Open in Google Maps
          </a>
        </Button>
      </div>
      <div className="relative aspect-[16/7] min-h-[220px] bg-muted">
        <iframe
          title={`${businessName} location map`}
          src={embedUrl}
          className="absolute inset-0 h-full w-full border-0"
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  );
}

// ─── Catalog Card ─────────────────────────────────────────────────────────────

function CatalogCard({
  item,
  vendorPhone,
  vendorName,
}: {
  item: CatalogItem;
  vendorPhone: string;
  vendorName: string;
}) {
  const priceLabel = (() => {
    if (item.price_type === "contact" || !item.price) return "Ask for price";
    if (item.price_type === "per_unit") return `₹${Number(item.price).toLocaleString("en-IN")} / ${item.price_unit ?? "unit"}`;
    if (item.price_type === "range" && item.price_max) {
      return `₹${Number(item.price).toLocaleString("en-IN")} – ₹${Number(item.price_max).toLocaleString("en-IN")}${item.price_unit ? ` / ${item.price_unit}` : ""}`;
    }
    return `₹${Number(item.price).toLocaleString("en-IN")}${item.price_unit ? ` / ${item.price_unit}` : ""}`;
  })();

  const cleanPhone = (vendorPhone || "").replace(/\D/g, "").slice(-10);
  const waMsg = encodeURIComponent(`Hi ${vendorName}, I'm interested in "${item.title}" listed on IndustryResource.`);

  return (
    <div className="overflow-hidden rounded-[6px] border border-border bg-page">
      {item.photo_url && (
        <div className="aspect-[16/10] overflow-hidden bg-muted">
          <img src={item.photo_url} alt={item.title} className="h-full w-full object-cover" loading="lazy" />
        </div>
      )}
      <div className="space-y-2 p-4">
        <h3 className="font-semibold text-ink">{item.title}</h3>
        {item.description && <p className="line-clamp-2 text-[13px] text-muted-text">{item.description}</p>}
        <p className="font-display text-lg font-bold text-primary tabular-nums">{priceLabel}</p>
        {cleanPhone && (
          <Button asChild variant="whatsapp" size="touch" className="w-full">
            <a href={`https://wa.me/91${cleanPhone}?text=${waMsg}`} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Enquire on WhatsApp
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Enquiry / Get Quote Form ─────────────────────────────────────────────────

function EnquiryForm({
  vendorId,
  userId,
  vendorName,
}: {
  vendorId: string;
  userId?: string;
  vendorName: string;
}) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    message: "",
    quantity: "",
    material: "",
    deadline: "",
    budget: "",
  });
  const [showDetails, setShowDetails] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) return;
    setBusy(true);

    let fullMessage = form.message.trim();
    if (form.quantity) fullMessage += `\nQuantity: ${form.quantity}`;
    if (form.material) fullMessage += `\nMaterial: ${form.material}`;
    if (form.deadline) fullMessage += `\nDeadline: ${form.deadline}`;
    if (form.budget) fullMessage += `\nBudget: ${form.budget}`;

    const { error } = await supabase.from("enquiries").insert({
      vendor_id: vendorId,
      customer_id: userId ?? null,
      name: form.name.trim(),
      phone: form.phone.trim(),
      message: fullMessage,
      channel: "form",
    });
    setBusy(false);

    if (error) {
      toast.error("Failed to send enquiry. Please try WhatsApp or call directly.");
      return;
    }

    setSent(true);
    toast.success("Enquiry sent to workshop");
    setForm({ name: "", phone: "", message: "", quantity: "", material: "", deadline: "", budget: "" });
    setShowDetails(false);
  };

  return (
    <div className="rounded-[6px] border border-border bg-surface p-5">
      <h2 className="font-display text-lg font-bold text-primary">Get quote</h2>
      <p className="mt-0.5 text-[13px] text-muted-text">Send your job details directly to {vendorName}.</p>

      {sent ? (
        <div className="mt-4 rounded-[4px] border border-success/25 bg-success-bg p-4 text-sm text-success">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Enquiry sent</p>
              <p className="mt-0.5 text-ink">The workshop can contact you on the phone number you provided.</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setSent(false)}>
            Send another enquiry
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <div>
            <Label htmlFor="enq-name" className="text-[13px] font-medium text-ink">
              Your name
            </Label>
            <Input
              id="enq-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Full name"
              required
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="enq-phone" className="text-[13px] font-medium text-ink">
              Phone / WhatsApp
            </Label>
            <Input
              id="enq-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="10-digit mobile number"
              required
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="enq-msg" className="text-[13px] font-medium text-ink">
              Job requirement
            </Label>
            <Textarea
              id="enq-msg"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              rows={3}
              placeholder="Part description, tolerances, or quantity..."
              required
              className="mt-1"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="flex min-h-[40px] w-full items-center justify-between rounded-[4px] border border-dashed border-input-border bg-page px-3 py-1.5 text-[13px] font-medium text-muted-text hover:border-primary hover:text-ink cursor-pointer"
          >
            <span>{showDetails ? "Hide extra details" : "Add quantity, material, deadline"}</span>
            {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showDetails && (
            <div className="space-y-3 rounded-[4px] border border-border bg-page p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="enq-qty" className="text-[13px] font-medium">
                    Quantity
                  </Label>
                  <Input
                    id="enq-qty"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    placeholder="e.g. 50 pcs"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="enq-mat" className="text-[13px] font-medium">
                    Material
                  </Label>
                  <Input
                    id="enq-mat"
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    placeholder="e.g. MS, SS 304"
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="enq-date" className="text-[13px] font-medium">
                    Deadline
                  </Label>
                  <Input
                    id="enq-date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    placeholder="e.g. 1 week"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="enq-budget" className="text-[13px] font-medium">
                    Budget (₹)
                  </Label>
                  <Input
                    id="enq-budget"
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    placeholder="e.g. ₹10,000"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          )}

          <Button type="submit" variant="action" size="touch" className="w-full" loading={busy}>
            {busy ? "Sending..." : "Get quote"}
          </Button>
        </form>
      )}
    </div>
  );
}

// ─── Report Review Dialog (writes to public.review_reports) ──────────────────

function ReportReviewButton({ reviewId, isSignedIn }: { reviewId: string; isSignedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<"spam" | "fake_deal" | "abusive" | "wrong_vendor" | "other">("spam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      toast.error("Please sign in to report a review.");
      setBusy(false);
      return;
    }

    const { error } = await compatibleSupabase.from("review_reports").insert({
      review_id: reviewId,
      reporter_id: u.user.id,
      reason,
      details: details.trim() || null,
    });
    setBusy(false);

    if (error) {
      if (error.code === "23505") toast.info("You already reported this review.");
      else toast.error(error.message || "Failed to submit report.");
      setOpen(false);
      return;
    }

    toast.success("Review reported for admin moderation.");
    setDetails("");
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!isSignedIn) {
            toast.info("Please sign in to report a review.");
            return;
          }
          setOpen(true);
        }}
        className="inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[13px] text-muted-text hover:bg-muted hover:text-danger cursor-pointer"
        aria-label="Report review"
      >
        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        Report
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle className="font-display text-lg font-bold text-primary">Report review</DialogTitle>
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <Label htmlFor={`rep-reason-${reviewId}`} className="text-[13px] font-medium">
                Reason
              </Label>
              <select
                id={`rep-reason-${reviewId}`}
                value={reason}
                onChange={(e) => setReason(e.target.value as typeof reason)}
                className="mt-1 min-h-[44px] w-full rounded-[4px] border border-input-border bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="spam">Spam or promotion</option>
                <option value="fake_deal">No real transaction / fake review</option>
                <option value="abusive">Abusive or offensive language</option>
                <option value="wrong_vendor">Posted on the wrong workshop</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <Label htmlFor={`rep-details-${reviewId}`} className="text-[13px] font-medium">
                Details (optional)
              </Label>
              <Textarea
                id={`rep-details-${reviewId}`}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={3}
                placeholder="Share any context for the moderation team..."
                className="mt-1"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="touch" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" size="touch" loading={busy}>
                Submit report
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Review Form (deal-verified via verify_review_deal() trigger) ────────────

interface DealOption {
  value: string;
  label: string;
  type: "enquiry" | "material_order" | "requirement";
  id: string;
}

function AddReviewForm({
  vendorId,
  isSignedIn,
  onReviewed,
}: {
  vendorId: string;
  isSignedIn: boolean;
  onReviewed: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [jobType, setJobType] = useState("");
  const [busy, setBusy] = useState(false);

  const { user } = useAuth();

  const { data: deals = [], isLoading: dealsLoading } = useQuery({
    enabled: isSignedIn && open && !!user?.id,
    queryKey: ["my-reviewable-deals", vendorId, user?.id],
    queryFn: async () => {
      const [enqRes, ordRes, reqRes] = await Promise.all([
        supabase
          .from("enquiries")
          .select("id,message,created_at")
          .eq("vendor_id", vendorId)
          .eq("customer_id", user!.id)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("material_orders")
          .select("id,total_amount,created_at")
          .eq("vendor_id", vendorId)
          .eq("buyer_id", user!.id)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("requirements")
          .select("id,title,created_at")
          .eq("customer_id", user!.id)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);

      const options: DealOption[] = [];
      for (const o of ordRes.data ?? []) {
        options.push({
          value: `material_order:${o.id}`,
          label: `Order ₹${Number(o.total_amount).toLocaleString("en-IN")} (${new Date(o.created_at).toLocaleDateString("en-IN")})`,
          type: "material_order",
          id: o.id,
        });
      }
      for (const e of enqRes.data ?? []) {
        options.push({
          value: `enquiry:${e.id}`,
          label: `Enquiry: ${(e.message ?? "").slice(0, 36)} (${new Date(e.created_at).toLocaleDateString("en-IN")})`,
          type: "enquiry",
          id: e.id,
        });
      }
      for (const r of reqRes.data ?? []) {
        options.push({
          value: `requirement:${r.id}`,
          label: `Requirement: ${r.title.slice(0, 36)} (${new Date(r.created_at).toLocaleDateString("en-IN")})`,
          type: "requirement",
          id: r.id,
        });
      }
      return options;
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const deal = deals.find((d) => d.value === selectedDeal);
    if (!deal) {
      toast.error("Please select the enquiry, requirement, or order you are reviewing.");
      return;
    }

    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      toast.error("Please sign in to write a review");
      setBusy(false);
      return;
    }

    const { error } = await compatibleSupabase.from("reviews").insert({
      vendor_id: vendorId,
      customer_id: u.user.id,
      rating,
      title: title.trim() || null,
      body: body.trim() || null,
      job_type: jobType.trim() || null,
      ...(deal.type === "enquiry" ? { enquiry_id: deal.id } : {}),
      ...(deal.type === "material_order" ? { material_order_id: deal.id } : {}),
      ...(deal.type === "requirement" ? { requirement_id: deal.id } : {}),
    });
    setBusy(false);

    if (error) {
      if (error.code === "23505") {
        toast.error("You have already reviewed this deal.");
      } else {
        toast.error(error.message || "Failed to submit review");
      }
      return;
    }

    toast.success("Thank you — your verified review has been published.");
    setTitle("");
    setBody("");
    setJobType("");
    setSelectedDeal("");
    setOpen(false);
    onReviewed();
  };

  if (!open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-border bg-page p-4">
        <div>
          <p className="font-semibold text-ink">Worked with this workshop?</p>
          <p className="text-[13px] text-muted-text">
            Reviews are verified by linking them to your real enquiry, requirement, or order (one per deal).
          </p>
        </div>
        {isSignedIn ? (
          <Button type="button" size="touch" variant="outline" onClick={() => setOpen(true)}>
            Write a review
          </Button>
        ) : (
          <Button asChild size="touch" variant="outline">
            <Link to="/auth">Sign in to review</Link>
          </Button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-[4px] border border-primary/40 bg-page p-4">
      <div className="flex items-center justify-between border-b border-border pb-2.5">
        <h3 className="font-display text-base font-bold text-ink">Write a verified review</h3>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>

      {dealsLoading ? (
        <p className="text-sm text-muted-text">Checking your enquiries and orders…</p>
      ) : deals.length === 0 ? (
        <div className="rounded-[4px] border border-border bg-surface p-4 text-sm text-muted-text">
          No enquiry, requirement, or order found on your account for this workshop yet. Send an enquiry using the{" "}
          <strong className="text-ink">Get quote</strong> form first — then you can leave a verified review.
        </div>
      ) : (
        <>
          <div>
            <Label htmlFor="rev-deal" className="text-[13px] font-medium text-ink">
              Select your deal *
            </Label>
            <select
              id="rev-deal"
              value={selectedDeal}
              onChange={(e) => setSelectedDeal(e.target.value)}
              required
              className="mt-1 min-h-[44px] w-full rounded-[4px] border border-input-border bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Choose an enquiry, requirement, or order…</option>
              {deals.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label className="text-[13px] font-medium text-ink">Rating</Label>
            <div className="mt-1 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="grid h-10 w-10 place-items-center rounded-[4px] hover:bg-surface cursor-pointer"
                  aria-label={`Rate ${star} out of 5`}
                >
                  <Star
                    className={`h-6 w-6 ${star <= rating ? "fill-premium text-premium" : "text-input-border"}`}
                    aria-hidden="true"
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-semibold text-ink tabular-nums">{rating} / 5</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="rev-title" className="text-[13px] font-medium">
                Title (optional)
              </Label>
              <Input
                id="rev-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Accurate CNC turning"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="rev-job" className="text-[13px] font-medium">
                Job type (optional)
              </Label>
              <Input
                id="rev-job"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                placeholder="e.g. Batch turning, welding"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="rev-body" className="text-[13px] font-medium">
              Your review
            </Label>
            <Textarea
              id="rev-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="Describe quality, turnaround time, and communication..."
              required
              className="mt-1"
            />
          </div>

          <Button type="submit" variant="default" size="touch" className="w-full" loading={busy}>
            {busy ? "Submitting..." : "Submit verified review"}
          </Button>
        </>
      )}
    </form>
  );
}
