import { cn } from "@/lib/utils";

export const INSTAGRAM_URL = "https://www.instagram.com/industryresource.in/";
export const INSTAGRAM_HANDLE = "@industryresource.in";

export function InstagramIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

/**
 * Floating right-side Instagram pop-up button.
 * - Mobile: docked neatly on the right side above the sticky bottom navigation bar.
 * - Desktop: sleek expandable pill in the bottom-right corner that reveals the handle on hover/focus.
 */
export function FloatingInstagram({ className }: { className?: string }) {
  return (
    <aside
      aria-label="Follow IndustryResource on Instagram"
      className={cn(
        "fixed right-0 z-30 bottom-[calc(var(--mobile-nav-height)+env(safe-area-inset-bottom,0px)+18px)] md:bottom-6 md:right-5",
        className,
      )}
    >
      {/* Mobile: right-edge docked floating pop-up tab */}
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Follow IndustryResource on Instagram (${INSTAGRAM_HANDLE})`}
        title={`Follow ${INSTAGRAM_HANDLE} on Instagram`}
        className="group flex h-12 w-11 items-center justify-center rounded-l-full border border-r-0 border-white/25 bg-[linear-gradient(135deg,#F58529_0%,#DD2A7B_52%,#8134AF_100%)] pl-1 text-white shadow-[0_6px_18px_rgba(24,32,38,0.24)] transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange md:hidden"
      >
        <InstagramIcon className="h-[22px] w-[22px] shrink-0" />
      </a>

      {/* Desktop: floating pill that expands smoothly on hover/focus */}
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Follow IndustryResource on Instagram (${INSTAGRAM_HANDLE})`}
        title={`Follow ${INSTAGRAM_HANDLE} on Instagram`}
        className="group hidden h-12 items-center gap-0 overflow-hidden rounded-full border border-white/25 bg-[linear-gradient(135deg,#F58529_0%,#DD2A7B_52%,#8134AF_100%)] px-3 text-white shadow-[0_8px_22px_rgba(24,32,38,0.24)] transition-all duration-200 ease-out hover:gap-2.5 hover:pr-4 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(24,32,38,0.30)] focus-visible:gap-2.5 focus-visible:pr-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange md:inline-flex"
      >
        <InstagramIcon className="h-[22px] w-[22px] shrink-0 transition-transform duration-200 group-hover:scale-105" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold opacity-0 transition-all duration-300 ease-out group-hover:max-w-[200px] group-hover:opacity-100 group-focus-visible:max-w-[200px] group-focus-visible:opacity-100">
          {INSTAGRAM_HANDLE}
        </span>
      </a>
    </aside>
  );
}
