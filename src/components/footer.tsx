import { Link } from "@tanstack/react-router";
import { Mail, MapPin } from "lucide-react";
import { FooterBannerAd } from "@/components/ad-slot";
import { CITY_ZONES, useMyVendor } from "@/lib/marketplace";
import { useAuth } from "@/lib/use-auth";

const FOOTER_CATEGORIES = [
  { label: "CNC Machining", slug: "cnc-machining" },
  { label: "Lathe Works", slug: "lathe-works" },
  { label: "Welding & Fabrication", slug: "welding-fabrication" },
  { label: "Hydraulic Repair", slug: "hydraulic-repair" },
  { label: "Tool Room", slug: "tool-room" },
  { label: "Steel Cutting", slug: "steel-cutting" },
  { label: "Motor Rewinding", slug: "motor-rewinding" },
  { label: "Spare Parts Supply", slug: "spare-parts-supply" },
];

export function Footer() {
  const zones = (CITY_ZONES["Belagavi"] ?? []).filter((z) => z !== "Other");
  const { user } = useAuth();
  const { data: myVendor } = useMyVendor(user?.id);

  return (
    <footer className="mt-12 bg-footer text-footer-foreground ir-mobile-bottom-pad">
      <div className="ir-container pt-4 empty:hidden">
        <FooterBannerAd />
      </div>

      <div className="ir-container grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-5">
        {/* Brand */}
        <div className="col-span-2 space-y-3 lg:col-span-1">
          <Link to="/" className="inline-flex items-center gap-2.5 text-white">
            <img
              src="/logo-96.png"
              alt="IndustryResource"
              width={36}
              height={36}
              className="h-9 w-9 rounded-[4px] bg-surface object-contain p-0.5"
            />
            <span className="font-display text-lg font-bold text-white">IndustryResource</span>
          </Link>
          <p className="text-sm leading-relaxed text-footer-foreground">
            B2B industrial marketplace starting in Belagavi, Karnataka. Direct contact with workshops on WhatsApp.
          </p>
          <ul className="space-y-1.5 text-sm">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
              <a href="mailto:admin@industryresource.in" className="hover:text-white hover:underline">
                admin@industryresource.in
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
              <span>Belagavi, Karnataka</span>
            </li>
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-white">Categories</h3>
          <ul className="space-y-2 text-sm">
            {FOOTER_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link
                  to="/browse"
                  search={{ category: c.slug } as never}
                  className="hover:text-white hover:underline"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Industrial zones */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-white">Industrial zones</h3>
          <ul className="space-y-2 text-sm">
            {zones.map((z) => (
              <li key={z}>
                <Link
                  to="/browse"
                  search={{ zone: z } as never}
                  className="hover:text-white hover:underline"
                >
                  {z}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Buyers */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-white">For buyers</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/browse" className="hover:text-white hover:underline">Browse workshops</Link></li>
            <li><Link to="/machines" className="hover:text-white hover:underline">Machines for sale</Link></li>
            <li><Link to="/materials" className="hover:text-white hover:underline">Materials &amp; spares</Link></li>
            <li><Link to="/listings" className="hover:text-white hover:underline">Classifieds</Link></li>
            <li><Link to="/requirements" className="hover:text-white hover:underline">Open requirements</Link></li>
            <li><Link to="/post-requirement" className="hover:text-white hover:underline">Post a requirement</Link></li>
          </ul>
        </div>

        {/* Suppliers & Legal */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-white">For suppliers</h3>
          <ul className="space-y-2 text-sm">
            {myVendor ? (
              <li>
                <Link
                  to="/vendor/$slug"
                  params={{ slug: myVendor.slug }}
                  className="font-semibold text-white hover:underline"
                >
                  View {myVendor.business_name}
                </Link>
              </li>
            ) : (
              <li>
                <Link to="/register-vendor" className="hover:text-white hover:underline">
                  List your business
                </Link>
              </li>
            )}
            <li><Link to="/machines/new" className="hover:text-white hover:underline">Sell a machine</Link></li>
            <li><Link to="/materials/new" className="hover:text-white hover:underline">Sell material / spares</Link></li>
            <li><Link to="/listings/new" className="hover:text-white hover:underline">Post a classified</Link></li>
            <li><Link to="/dashboard" className="hover:text-white hover:underline">Vendor dashboard</Link></li>
            <li><Link to="/auth" className="hover:text-white hover:underline">Login / sign up</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="ir-container flex flex-col items-start justify-between gap-3 py-4 text-[13px] text-footer-foreground sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} IndustryResource.in</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="hover:text-white hover:underline">Privacy policy</Link>
            <Link to="/terms" className="hover:text-white hover:underline">Terms of use</Link>
            <Link to="/refund-policy" className="hover:text-white hover:underline">Refund policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
