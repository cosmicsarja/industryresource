import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { FooterBannerAd } from "@/components/ad-slot";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, InstagramIcon } from "@/components/floating-instagram";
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
    <footer className="mt-12 border-t border-[#D5CEC6] bg-[linear-gradient(165deg,#E8E3DE_0%,#EFEBE6_55%,#E5DFD8_100%)] text-footer-foreground shadow-[0_-10px_28px_-14px_rgba(34,29,25,0.12),inset_0_2px_0_rgba(255,255,255,0.72)] ir-mobile-bottom-pad">
      <div className="ir-container pt-4 empty:hidden">
        <FooterBannerAd />
      </div>

      <div className="ir-container grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-5">
        {/* Brand */}
        <div className="col-span-2 space-y-3 lg:col-span-1">
          <Link to="/" className="inline-flex items-center gap-2.5 text-ink">
            <img
              src="/logo-96.png"
              alt="IndustryResource"
              width={38}
              height={38}
              className="h-9.5 w-9.5 rounded-[8px] border border-[#D8DFE7] bg-white object-contain p-0.5 shadow-[0_3px_8px_-2px_rgba(15,23,42,0.12)]"
            />
            <span className="font-display text-lg font-bold text-ink">IndustryResource</span>
          </Link>
          <p className="text-sm leading-relaxed text-footer-foreground">
            B2B industrial marketplace starting in Belagavi, Karnataka. Direct contact with workshops on WhatsApp.
          </p>
          <ul className="space-y-1.5 text-sm">
            <li className="flex items-center gap-2">
              <InstagramIcon className="h-4 w-4 shrink-0 text-[#E98135]" />
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink hover:text-link hover:underline"
              >
                {INSTAGRAM_HANDLE}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Belagavi, Karnataka</span>
            </li>
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-ink">Categories</h3>
          <ul className="space-y-2 text-sm">
            {FOOTER_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link
                  to="/browse"
                  search={{ category: c.slug } as never}
                  className="hover:text-ink hover:underline"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Industrial zones */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-ink">Industrial zones</h3>
          <ul className="space-y-2 text-sm">
            {zones.map((z) => (
              <li key={z}>
                <Link
                  to="/browse"
                  search={{ zone: z } as never}
                  className="hover:text-ink hover:underline"
                >
                  {z}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Buyers */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-ink">For buyers</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/browse" className="hover:text-ink hover:underline">Browse workshops</Link></li>
            <li><Link to="/machines" className="hover:text-ink hover:underline">Machines for sale</Link></li>
            <li><Link to="/materials" className="hover:text-ink hover:underline">Materials &amp; spares</Link></li>
            <li><Link to="/requirements" className="hover:text-ink hover:underline">Open requirements</Link></li>
            <li><Link to="/post-requirement" className="hover:text-ink hover:underline">Post a requirement</Link></li>
          </ul>
        </div>

        {/* Suppliers & Legal */}
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold text-ink">For suppliers</h3>
          <ul className="space-y-2 text-sm">
            {myVendor ? (
              <li>
                <Link
                  to="/vendor/$slug"
                  params={{ slug: myVendor.slug }}
                  className="font-semibold text-ink hover:underline"
                >
                  View {myVendor.business_name}
                </Link>
              </li>
            ) : (
              <li>
                <Link to="/register-vendor" className="hover:text-ink hover:underline">
                  List your business
                </Link>
              </li>
            )}
            <li><Link to="/machines/new" className="hover:text-ink hover:underline">Sell a machine</Link></li>
            <li><Link to="/materials/new" className="hover:text-ink hover:underline">Sell material / spares</Link></li>
            <li><Link to="/dashboard" className="hover:text-ink hover:underline">Vendor dashboard</Link></li>
            <li><Link to="/auth" className="hover:text-ink hover:underline">Login / sign up</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#D6DCE4]">
        <div className="ir-container flex flex-col items-start justify-between gap-3 py-4 text-[13px] text-footer-foreground sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} IndustryResource.in</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="hover:text-ink hover:underline">Privacy policy</Link>
            <Link to="/terms" className="hover:text-ink hover:underline">Terms of use</Link>
            <Link to="/refund-policy" className="hover:text-ink hover:underline">Refund policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
