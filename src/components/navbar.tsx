import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Search,
  Menu,
  X,
  Home,
  FilePlus2,
  ClipboardList,
  User,
  MapPin,
  ChevronDown,
  Factory,
  Cog,
  Layers,
  LogOut,
  LayoutDashboard,
  ShoppingBag,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage, type Lang } from "@/lib/i18n";
import { useAuth } from "@/lib/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { CITIES, CITY_ZONES, useMyVendor } from "@/lib/marketplace";
import { SmartSearchInput, saveRecentSearch } from "@/components/smart-search-bar";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, InstagramIcon } from "@/components/floating-instagram";
import { cn } from "@/lib/utils";

const LANG_OPTIONS: { code: Lang; short: string; label: string }[] = [
  { code: "en", short: "EN", label: "English" },
  { code: "kn", short: "KN", label: "ಕನ್ನಡ" },
  { code: "hi", short: "HI", label: "हिंदी" },
  { code: "mr", short: "MR", label: "मराठी" },
];

export function Navbar() {
  const { t, lang, setLang } = useLanguage();
  const { user, isAuthenticated, signOut } = useAuth();
  const { data: myVendor } = useMyVendor(user?.id);
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [city, setCity] = useState<string>(CITIES[0] ?? "Belagavi");
  const [keyword, setKeyword] = useState("");
  const [categorySlug, setCategorySlug] = useState("all");
  const [zone, setZone] = useState("all");

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("categories")
        .select("id,name,name_kn,slug,icon")
        .eq("is_active", true)
        .order("sort_order");
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const zones = CITY_ZONES[city] ?? [];
  const currentLang = LANG_OPTIONS.find((l) => l.code === lang) ?? LANG_OPTIONS[0];

  const handleSearch = (e?: React.FormEvent, explicitKeyword?: string) => {
    e?.preventDefault();
    const term = (explicitKeyword ?? keyword).trim();
    if (term) saveRecentSearch(term);
    const search: Record<string, string> = {};
    if (term) search.q = term;
    if (categorySlug && categorySlug !== "all") search.category = categorySlug;
    if (zone && zone !== "all") search.zone = zone;
    navigate({ to: "/browse", search: search as never });
    setMobileMenuOpen(false);
  };

  const navItems = [
    { to: "/browse", label: "Workshops", icon: Factory },
    { to: "/machines", label: "Machines", icon: Cog },
    { to: "/materials", label: "Materials", icon: Layers },
    { to: "/requirements", label: t("requirements"), icon: ClipboardList },
  ] as const;

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-[4px] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 w-full border-b border-[#D2DAE5] bg-white text-ink shadow-[0_3px_12px_-4px_rgba(24,38,58,0.10)]">
        {/* ─── DESKTOP UTILITY ROW ────────────────────────────────────────── */}
        <div className="hidden border-b border-[#E1E7F0] bg-[#F3F6FA] md:block">
          <div className="ir-container flex h-9 items-center justify-between gap-4 text-[13px] text-muted-text">
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2 font-medium text-[#2C3A4D] transition-colors hover:bg-white hover:text-[#2D5FA8] cursor-pointer"
                    aria-label="Select city"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#2D5FA8]" aria-hidden="true" />
                    <span>{city}</span>
                    <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-44">
                  <DropdownMenuLabel className="text-[13px] text-muted-text">Industrial city</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {CITIES.map((c) => (
                    <DropdownMenuItem
                      key={c}
                      onClick={() => {
                        setCity(c);
                        setZone("all");
                      }}
                    >
                      {c}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <div className="px-2.5 py-1.5 text-[13px] text-muted-text">More cities coming soon</div>
                </DropdownMenuContent>
              </DropdownMenu>

              <span className="h-3.5 w-px bg-[#CFD8E4]" aria-hidden="true" />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2 font-medium text-[#2C3A4D] transition-colors hover:bg-white hover:text-[#2D5FA8] cursor-pointer"
                    aria-label="Select language"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#4C4F8C]" aria-hidden="true" />
                    <span>{currentLang.label}</span>
                    <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-40">
                  {LANG_OPTIONS.map((opt) => (
                    <DropdownMenuItem key={opt.code} onClick={() => setLang(opt.code)}>
                      <span className={cn(lang === opt.code && "font-semibold text-primary")}>
                        {opt.label} ({opt.short})
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <span className="h-3.5 w-px bg-[#CFD8E4]" aria-hidden="true" />

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2 font-medium text-[#2C3A4D] transition-colors hover:bg-white hover:text-[#D46520]"
                aria-label={`Follow IndustryResource on Instagram (${INSTAGRAM_HANDLE})`}
              >
                <InstagramIcon className="h-3.5 w-3.5 text-[#D46520]" />
                <span>Instagram</span>
              </a>
            </div>

            <div className="flex items-center gap-2.5">
              {myVendor ? (
                <>
                  <Link
                    to="/vendor/$slug"
                    params={{ slug: myVendor.slug }}
                    className="inline-flex h-6 items-center gap-1.5 rounded-full border border-[#C4D6EE] bg-[#E9F1FC] px-2.5 text-[12.5px] font-semibold text-[#245091] transition-colors hover:bg-[#DCE9FA]"
                  >
                    <Factory className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="max-w-[180px] truncate">{myVendor.business_name}</span>
                  </Link>
                  <Link
                    to="/dashboard"
                    className="inline-flex h-7 items-center rounded-[5px] px-2 font-medium text-[#2C3A4D] transition-colors hover:bg-white hover:text-[#2D5FA8]"
                  >
                    Dashboard
                  </Link>
                </>
              ) : (
                <Link
                  to="/register-vendor"
                  className="inline-flex h-6 items-center rounded-full border border-[#EBCBB4] bg-[#FBF0E6] px-2.5 text-[12.5px] font-semibold text-[#B45314] transition-colors hover:bg-[#F7E3D2]"
                >
                  {t("listBusiness")}
                </Link>
              )}

              <span className="h-3.5 w-px bg-[#CFD8E4]" aria-hidden="true" />

              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2 font-medium text-[#2C3A4D] transition-colors hover:bg-white hover:text-[#2D5FA8] cursor-pointer"
                    >
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="max-w-[140px] truncate">
                        {myVendor ? "Account" : (user?.user_metadata?.full_name ?? "My profile")}
                      </span>
                      <ChevronDown className="h-3 w-3 opacity-80" aria-hidden="true" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60">
                    {myVendor && (
                      <>
                        <DropdownMenuLabel className="truncate text-[13px] font-semibold text-primary">
                          {myVendor.business_name}
                        </DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => navigate({ to: "/vendor/$slug", params: { slug: myVendor.slug } })}>
                          <Factory className="h-4 w-4 text-primary" aria-hidden="true" />
                          View public profile
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate({ to: "/dashboard" })}>
                          <LayoutDashboard className="h-4 w-4 text-primary" aria-hidden="true" />
                          Vendor dashboard
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate({ to: "/machines/new" })}>
                          <Cog className="h-4 w-4 text-primary" aria-hidden="true" />
                          Sell a machine
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate({ to: "/materials/new" })}>
                          <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
                          Sell material / spares
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuLabel className="text-[13px] text-muted-text">Account &amp; buyer</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => navigate({ to: "/customer-dashboard" })}>
                      <ShoppingBag className="h-4 w-4 text-primary" aria-hidden="true" />
                      My profile &amp; orders
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate({ to: "/post-requirement" })}>
                      <FilePlus2 className="h-4 w-4 text-action" aria-hidden="true" />
                      {t("postRequirement")}
                    </DropdownMenuItem>
                    {!myVendor && (
                      <DropdownMenuItem onClick={() => navigate({ to: "/register-vendor" })}>
                        <Factory className="h-4 w-4 text-primary" aria-hidden="true" />
                        {t("listBusiness")}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={async () => {
                        await signOut();
                        navigate({ to: "/" });
                      }}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {t("logout")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link to="/auth" className="font-semibold text-primary hover:underline">
                  {t("login")}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* ─── DESKTOP MAIN ROW ───────────────────────────────────────────── */}
        <div className="hidden md:block">
          <div className="ir-container flex h-16 items-center gap-3 lg:gap-4">
            <Link to="/" className="flex shrink-0 items-center gap-2 text-ink lg:gap-2.5">
              <img
                src="/logo-96.png"
                alt="IndustryResource"
                width={38}
                height={38}
                decoding="async"
                className="h-9.5 w-9.5 rounded-[8px] border border-[#D4DADF] bg-white object-contain p-0.5 shadow-[0_2px_6px_-2px_rgba(24,38,58,0.14)]"
              />
              <span className="font-display text-lg font-bold leading-none tracking-tight text-[#111827] lg:text-xl">
                IndustryResource
              </span>
            </Link>

            <form
              onSubmit={handleSearch}
              className="relative flex min-w-0 flex-1 items-stretch rounded-[8px] border border-[#C4D0E0] bg-white text-ink shadow-[0_3px_10px_-3px_rgba(45,95,168,0.12)] focus-within:border-[#2D5FA8] focus-within:ring-2 focus-within:ring-[#2D5FA8]/15"
              role="search"
              aria-label="Search workshops"
            >
              <label htmlFor="hdr-cat" className="sr-only">
                Category
              </label>
              <select
                id="hdr-cat"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="hidden w-36 shrink-0 rounded-l-[7px] border-r border-[#D8E0EB] bg-[#F4F7FB] px-2.5 text-sm font-medium text-[#1F2A3A] focus:outline-none lg:block xl:w-44 xl:px-3"
              >
                <option value="all">{t("allCategories")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {lang === "kn" && c.name_kn ? c.name_kn : c.name}
                  </option>
                ))}
              </select>

              <SmartSearchInput
                id="hdr-q"
                value={keyword}
                onChange={setKeyword}
                onSubmitKeyword={(term) => handleSearch(undefined, term)}
                categories={categories}
                zones={zones}
                placeholder={t("searchPlaceholder")}
                ariaLabel="Search workshops, machines or zones"
                inputClassName="h-10 rounded-l-[7px] lg:rounded-none text-sm focus:ring-0"
                showShortcutHint
                enableGlobalSlash
              />

              <label htmlFor="hdr-zone" className="sr-only">
                Zone
              </label>
              <select
                id="hdr-zone"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="hidden w-36 shrink-0 border-l border-[#D8E0EB] bg-[#F4F7FB] px-2.5 text-sm font-medium text-[#1F2A3A] focus:outline-none xl:block xl:w-40 xl:px-3"
              >
                <option value="all">{t("allZones")}</option>
                {zones
                  .filter((z) => z !== "Other")
                  .map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
              </select>

              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-r-[7px] bg-[linear-gradient(180deg,#4277C4_0%,#2D5FA8_100%)] px-3.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-all hover:brightness-105 active:translate-y-px cursor-pointer lg:px-4"
                aria-label="Search"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span className="hidden lg:inline">Search</span>
              </button>
            </form>

            <Button asChild variant="action" size="touch" className="shrink-0 whitespace-nowrap">
              <Link to="/post-requirement">Post requirement</Link>
            </Button>
          </div>
        </div>

        {/* ─── DESKTOP NAV ROW ────────────────────────────────────────────── */}
        <nav
          aria-label="Primary navigation"
          className="hidden border-t border-[#E4E9F0] bg-[#FAFBFD] text-ink md:block"
        >
          <div className="ir-container flex h-12 items-center gap-1.5 py-1.5">
            {navItems.map((item) => {
              const active = isActive(item.to);
              const tone =
                item.to === "/browse"
                  ? active
                    ? "border-[#A9C2E6] bg-[#EAF1FC] text-[#245091] shadow-[0_2px_0_#C2D4EC]"
                    : "hover:border-[#CFDCEE] hover:bg-[#F1F6FC] hover:text-[#245091]"
                  : item.to === "/machines"
                    ? active
                      ? "border-[#BBBDE0] bg-[#EEF0FA] text-[#3F4278] shadow-[0_2px_0_#CACCE5]"
                      : "hover:border-[#D2D3EA] hover:bg-[#F3F4FB] hover:text-[#3F4278]"
                    : item.to === "/materials"
                      ? active
                        ? "border-[#DEC1A6] bg-[#F8F0E8] text-[#834B1D] shadow-[0_2px_0_#E3CCB6]"
                        : "hover:border-[#E6D1BC] hover:bg-[#FAF4EE] hover:text-[#834B1D]"
                      : active
                        ? "border-[#EAC0A4] bg-[#FDF1E8] text-[#B45314] shadow-[0_2px_0_#ECCBB4]"
                        : "hover:border-[#EED2BE] hover:bg-[#FEF5EE] hover:text-[#B45314]";
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[7px] border px-3.5 text-sm font-semibold transition-all lg:px-4",
                    active ? tone : cn("border-transparent text-[#2C3A4D]", tone),
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="ml-auto hidden items-center gap-2 whitespace-nowrap text-[12.5px] lg:flex">
              <Link
                to="/machines/new"
                className="inline-flex h-8 items-center rounded-[6px] border border-[#D4D6EC] bg-white px-3 font-semibold text-[#3F4278] shadow-[0_1px_0_#DCE0EE] transition-colors hover:border-[#4C4F8C] hover:bg-[#F2F3FA]"
              >
                Sell a machine
              </Link>
              <Link
                to="/materials/new"
                className="inline-flex h-8 items-center rounded-[6px] border border-[#E5CEB8] bg-white px-3 font-semibold text-[#8A4E1D] shadow-[0_1px_0_#E8D5C2] transition-colors hover:border-[#9E5B24] hover:bg-[#FAF2EA]"
              >
                Sell material
              </Link>
            </div>
          </div>
        </nav>

        {/* ─── MOBILE HEADER ──────────────────────────────────────────────── */}
        <div className="md:hidden">
          <div className="flex h-14 items-center justify-between gap-2 px-4">
            <Link to="/" className="flex items-center gap-2 text-ink">
              <img
                src="/logo-96.png"
                alt="IndustryResource"
                width={32}
                height={32}
                className="h-8 w-8 rounded-[6px] border border-[#E2E7EE] bg-white object-contain p-0.5 shadow-[0_2px_6px_-1px_rgba(15,23,42,0.12)]"
              />
              <span className="font-display text-lg font-bold leading-none text-ink">
                IndustryResource
              </span>
            </Link>

            <div className="flex items-center gap-1.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex min-h-[40px] items-center rounded-[6px] border border-[#D4DCE6] bg-[#F5F7FA] px-2.5 text-[13px] font-semibold text-ink shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                    aria-label="Select language"
                  >
                    {currentLang.short}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  {LANG_OPTIONS.map((opt) => (
                    <DropdownMenuItem key={opt.code} onClick={() => setLang(opt.code)}>
                      {opt.label} ({opt.short})
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="grid h-11 w-11 place-items-center rounded-[6px] text-ink hover:bg-muted"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          <form onSubmit={handleSearch} className="px-4 pb-3" role="search" aria-label="Search workshops">
            <div className="flex rounded-[8px] border border-[#C4D0E0] bg-white text-ink shadow-[0_3px_10px_-3px_rgba(45,95,168,0.12)] focus-within:border-[#2D5FA8]">
              <SmartSearchInput
                value={keyword}
                onChange={setKeyword}
                onSubmitKeyword={(term) => handleSearch(undefined, term)}
                onPickSuggestion={() => setMobileMenuOpen(false)}
                categories={categories}
                zones={zones}
                placeholder={t("searchPlaceholder")}
                ariaLabel="Search workshops, machines or zones"
                inputClassName="min-h-[44px] rounded-l-[7px] text-base"
              />
              <button
                type="submit"
                className="grid min-h-[44px] w-12 shrink-0 place-items-center rounded-r-[7px] bg-[linear-gradient(180deg,#4277C4_0%,#2D5FA8_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-all hover:brightness-105 active:translate-y-px cursor-pointer"
                aria-label="Search"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </form>

          {mobileMenuOpen && (
            <div className="max-h-[calc(100vh-116px)] overflow-y-auto border-t border-border bg-surface text-ink ir-overlay-shadow">
              <div className="flex items-center justify-between gap-3 border-b border-border bg-page px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{city}</span>
                </div>
                <Button asChild variant="action" size="touch" onClick={() => setMobileMenuOpen(false)}>
                  <Link to="/post-requirement">Post requirement</Link>
                </Button>
              </div>
              <nav className="flex flex-col divide-y divide-border" aria-label="Mobile menu">
                {navItems.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex min-h-[48px] items-center gap-3 px-4 text-base font-medium hover:bg-muted",
                        active ? "bg-page font-semibold text-primary border-l-4 border-primary pl-3" : "text-ink",
                      )}
                    >
                      <item.icon className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                {myVendor ? (
                  <Link
                    to="/vendor/$slug"
                    params={{ slug: myVendor.slug }}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[48px] items-center gap-3 px-4 text-base font-semibold text-primary hover:bg-muted"
                  >
                    <Factory className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span className="truncate">View {myVendor.business_name}</span>
                  </Link>
                ) : (
                  <Link
                    to="/register-vendor"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[48px] items-center gap-3 px-4 text-base font-medium text-ink hover:bg-muted"
                  >
                    <Factory className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <span>{t("listBusiness")}</span>
                  </Link>
                )}
                <Link
                  to="/machines/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[48px] items-center gap-3 px-4 text-base font-medium text-ink hover:bg-muted"
                >
                  <Cog className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sell a machine</span>
                </Link>
                <Link
                  to="/materials/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[48px] items-center gap-3 px-4 text-base font-medium text-ink hover:bg-muted"
                >
                  <Layers className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sell material / spares</span>
                </Link>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[48px] items-center gap-3 px-4 text-base font-medium text-ink hover:bg-muted"
                >
                  <InstagramIcon className="h-5 w-5 text-brand-orange" />
                  <span>Follow on Instagram ({INSTAGRAM_HANDLE})</span>
                </a>
                {isAuthenticated ? (
                  <>
                    {myVendor && (
                      <Link
                        to="/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-[48px] items-center gap-3 px-4 text-base font-medium text-ink hover:bg-muted"
                      >
                        <LayoutDashboard className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                        <span>Vendor dashboard</span>
                      </Link>
                    )}
                    <Link
                      to="/customer-dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[48px] items-center gap-3 px-4 text-base font-medium text-ink hover:bg-muted"
                    >
                      <ShoppingBag className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                      <span>My profile &amp; orders</span>
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOut();
                        setMobileMenuOpen(false);
                        navigate({ to: "/" });
                      }}
                      className="flex min-h-[48px] w-full items-center gap-3 px-4 text-left text-base font-medium text-danger hover:bg-danger-bg"
                    >
                      <LogOut className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      <span>{t("logout")}</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[48px] items-center gap-3 px-4 text-base font-semibold text-primary hover:bg-muted"
                  >
                    <User className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{t("login")}</span>
                  </Link>
                )}
              </nav>
            </div>
          )}
        </div>
      </header>

      {/* ─── MOBILE STICKY BOTTOM BAR ─────────────────────────────────────── */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DCE0E5] bg-white shadow-[0_-4px_16px_-6px_rgba(24,32,38,0.10)] ir-safe-bottom md:hidden"
      >
        <div className="grid h-[60px] grid-cols-5">
          {[
            { to: "/", label: "Home", icon: Home, active: location.pathname === "/" },
            { to: "/browse", label: "Search", icon: Search, active: location.pathname.startsWith("/browse") },
            {
              to: "/post-requirement",
              label: "Post",
              icon: FilePlus2,
              active: location.pathname.startsWith("/post-requirement"),
              highlight: true,
            },
            {
              to: "/requirements",
              label: "Needs",
              icon: ClipboardList,
              active: location.pathname.startsWith("/requirements"),
            },
            {
              to: isAuthenticated ? (myVendor ? "/dashboard" : "/customer-dashboard") : "/auth",
              label: myVendor ? "Business" : isAuthenticated ? "Profile" : "Account",
              icon: User,
              active:
                location.pathname.startsWith("/auth") ||
                location.pathname.startsWith("/dashboard") ||
                location.pathname.startsWith("/customer-dashboard"),
            },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className={cn(
                "relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 border-t-2 px-1 text-[12px] font-medium transition-colors",
                item.highlight
                  ? item.active
                    ? "border-action text-action font-semibold"
                    : "border-transparent text-action font-semibold"
                  : item.active
                    ? "border-primary text-primary font-semibold"
                    : "border-transparent text-muted-text",
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" strokeWidth={item.active || item.highlight ? 2.25 : 1.75} aria-hidden="true" />
              <span className="truncate max-w-full leading-tight">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
