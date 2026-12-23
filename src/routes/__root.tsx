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
import { reportLovableError } from "../lib/lovable-error-reporting";
import { LanguageProvider, useLanguage } from "@/lib/i18n";

const SITE_URL = "https://www.industryresource.in";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-16">
      <div className="w-full max-w-lg rounded-[6px] border border-border bg-surface p-8">
        <p className="font-display text-sm font-semibold text-muted-text">Error 404</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-primary">Page not found</h1>
        <p className="mt-2 text-sm text-muted-text">
          The page you tried to open doesn&apos;t exist or may have moved. Try searching or go back to a section below.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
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

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-16">
      <div className="w-full max-w-md rounded-[6px] border border-border bg-surface p-8">
        <h1 className="font-display text-2xl font-bold text-primary">This page didn&apos;t load</h1>
        <p className="mt-2 text-sm text-muted-text">Something went wrong. Try again or return to the homepage.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Try again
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
        { name: "theme-color", content: "#0E3A66" },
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
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ScriptFontLoader />
        <Outlet />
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
