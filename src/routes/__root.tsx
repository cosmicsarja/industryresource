import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { LanguageProvider, useLanguage } from "@/lib/i18n";
import { FloatingInstagram } from "@/components/floating-instagram";

const SITE_URL = "https://www.industryresource.in";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-10 sm:py-16">
      <div className="w-full max-w-lg rounded-[6px] border border-border bg-surface p-5 sm:p-8">
        <p className="font-display text-sm font-semibold text-muted-text">Error 404</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-primary sm:text-3xl">Page not found</h1>
        <p className="mt-2 text-sm text-muted-text">
          The page you tried to open doesn&apos;t exist or may have moved. Try searching or go back to a section below.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Go home
          </Link>
          <Link
            to="/browse"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-input-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-muted"
          >
            Browse workshops
          </Link>
          <Link
            to="/machines"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-input-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-muted"
          >
            Machines
          </Link>
          <Link
            to="/requirements"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-input-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-muted"
          >
            Requirements
          </Link>
        </div>
      </div>
    </div>
  );
}

function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /dynamically imported module|Loading chunk|Importing a module script failed|Failed to fetch module/i.test(msg);
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const detail = error instanceof Error ? error.message : "";

  useEffect(() => {
    if (typeof window === "undefined" || !isChunkLoadError(error)) return;
    const key = "ir_chunk_reload_at";
    const last = Number(window.sessionStorage.getItem(key) || 0);
    if (Date.now() - last > 15000) {
      window.sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-10 sm:py-16">
      <div className="w-full max-w-md rounded-[6px] border border-border bg-surface p-5 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-primary">This page didn&apos;t load</h1>
        <p className="mt-2 text-sm text-muted-text">
          Something went wrong. If the site was just updated, please refresh once.
        </p>
        {detail && (
          <p className="mt-3 rounded-[4px] border border-border bg-page px-3 py-2 text-[12px] text-muted-text break-words">
            {detail.slice(0, 220)}
          </p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            onClick={() => {
              if (typeof window !== "undefined") window.location.reload();
              else {
                router.invalidate();
                reset();
              }
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover cursor-pointer"
          >
            Reload page
          </button>
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-input-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-muted"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => {
    const adsClient = import.meta.env.VITE_ADSENSE_CLIENT_ID;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        { name: "theme-color", content: "#EFECE9" },
        { title: "IndustryResource — B2B Industrial Marketplace in Belagavi" },
        {
          name: "description",
          content:
            "Find CNC machining, lathe, welding, fabrication and hydraulic repair workshops in Belagavi. Compare machines and contact vendors directly on WhatsApp.",
        },
        { property: "og:site_name", content: "IndustryResource" },
        { property: "og:title", content: "IndustryResource — B2B Industrial Marketplace in Belagavi" },
        {
          property: "og:description",
          content:
            "Find CNC machining, lathe, welding, fabrication and hydraulic repair workshops in Belagavi. Contact vendors directly on WhatsApp.",
        },
        { property: "og:type", content: "website" },
        { property: "og:url", content: SITE_URL },
        { property: "og:image", content: `${SITE_URL}/hero-bg.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "IndustryResource — B2B Industrial Marketplace in Belagavi" },
        {
          name: "twitter:description",
          content:
            "Find CNC machining, lathe, welding, fabrication and hydraulic repair workshops in Belagavi. Direct WhatsApp connect.",
        },
        { name: "twitter:image", content: `${SITE_URL}/hero-bg.jpg` },
      ],
      links: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "apple-touch-icon", href: "/logo-128.png" },
        { rel: "stylesheet", href: appCss },
        { rel: "dns-prefetch", href: "https://fonts.googleapis.com" },
        { rel: "dns-prefetch", href: "https://fonts.gstatic.com" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Anek+Latin:wght@500;600;700&family=Noto+Sans:wght@400;500;600;700&display=swap",
        },
      ],
      scripts: adsClient
        ? [
            {
              src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsClient}`,
              async: true,
              crossOrigin: "anonymous" as const,
            },
          ]
        : [],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="bg-page text-ink">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Dynamically load Kannada / Devanagari fonts only when the user selects those languages. */
function ScriptFontLoader() {
  const { lang } = useLanguage();
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;

    const ensureFont = (id: string, href: string) => {
      if (document.getElementById(id)) return;
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
    };

    if (lang === "kn") {
      ensureFont(
        "ir-font-kn",
        "https://fonts.googleapis.com/css2?family=Anek+Kannada:wght@500;600;700&family=Noto+Sans+Kannada:wght@400;500;600;700&display=swap",
      );
    } else if (lang === "hi" || lang === "mr") {
      ensureFont(
        "ir-font-deva",
        "https://fonts.googleapis.com/css2?family=Anek+Devanagari:wght@500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap",
      );
    }
  }, [lang]);

  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPreloadError = () => {
      const key = "ir_chunk_reload_at";
      const last = Number(window.sessionStorage.getItem(key) || 0);
      if (Date.now() - last > 15000) {
        window.sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    };
    window.addEventListener("vite:preloadError", onPreloadError);
    return () => window.removeEventListener("vite:preloadError", onPreloadError);
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ScriptFontLoader />
        <Outlet />
        <FloatingInstagram />
        <Toaster
          position="top-right"
          toastOptions={{
            className: "rounded-[4px] border border-border bg-surface text-ink ir-overlay-shadow",
          }}
        />
      </LanguageProvider>
    </QueryClientProvider>
  );
}
