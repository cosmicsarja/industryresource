import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/components/floating-instagram";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use | IndustryResource" },
      { name: "description", content: "Terms of use draft for IndustryResource.in." },
      { property: "og:url", content: "https://www.industryresource.in/terms" },
    ],
    links: [{ rel: "canonical", href: "https://www.industryresource.in/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />
      <main className="ir-container flex-1 py-8">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Terms of use" }]} />
        <article className="mt-4 max-w-3xl rounded-[6px] border border-border bg-surface p-6 md:p-8 space-y-4">
          <div className="inline-flex rounded-[4px] border border-premium/25 bg-premium-bg px-2.5 py-1 text-[13px] font-semibold text-premium">
            Placeholder draft — owner legal review required before launch
          </div>
          <h1 className="font-display text-3xl font-bold text-primary">Terms of use</h1>
          <p className="text-sm text-muted-text">Last updated: Placeholder date</p>
          <p className="text-sm text-ink leading-relaxed">
            IndustryResource.in is a B2B directory and marketplace connecting industrial buyers and suppliers. Buyers and
            sellers are responsible for verifying specifications, pricing, taxes, and delivery terms before completing a
            transaction.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">1. Accurate listings</h2>
          <p className="text-sm text-ink leading-relaxed">
            Suppliers must submit accurate workshop details, genuine machine/material photos, and honest availability.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">2. Verification badge</h2>
          <p className="text-sm text-ink leading-relaxed">
            A &ldquo;Verified&rdquo; badge indicates that IndustryResource completed its listed verification check. Paid
            promotion plans do not substitute for genuine verification unless approved by the team.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">3. Contact</h2>
          <p className="text-sm text-ink leading-relaxed">
            Questions about these terms? Message us on Instagram at{" "}
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link hover:underline"
            >
              {INSTAGRAM_HANDLE}
            </a>
            .
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
