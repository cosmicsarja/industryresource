import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/components/floating-instagram";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | IndustryResource" },
      { name: "description", content: "Privacy policy draft for IndustryResource.in." },
      { property: "og:url", content: "https://www.industryresource.in/privacy" },
    ],
    links: [{ rel: "canonical", href: "https://www.industryresource.in/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />
      <main className="ir-container flex-1 py-8">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Privacy policy" }]} />
        <article className="mt-4 max-w-3xl rounded-[6px] border border-border bg-surface p-6 md:p-8 space-y-4">
          <div className="inline-flex rounded-[4px] border border-premium/25 bg-premium-bg px-2.5 py-1 text-[13px] font-semibold text-premium">
            Placeholder draft — owner legal review required before launch
          </div>
          <h1 className="font-display text-3xl font-bold text-primary">Privacy policy</h1>
          <p className="text-sm text-muted-text">Last updated: Placeholder date</p>
          <p className="text-sm text-ink leading-relaxed">
            IndustryResource.in collects account information (name, email, phone number) and business listing details
            submitted by buyers and workshop suppliers to operate the marketplace.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">1. Information we collect</h2>
          <p className="text-sm text-ink leading-relaxed">
            Profile details, business contact details, uploaded photos, posted requirements, enquiries, and order
            records needed to connect buyers and suppliers.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">2. How we use information</h2>
          <p className="text-sm text-ink leading-relaxed">
            To display public business listings, send enquiries to suppliers, process payments through Razorpay, and
            improve search relevance. We do not sell personal phone numbers to third-party brokers.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">3. Contact</h2>
          <p className="text-sm text-ink leading-relaxed">
            For data access or deletion requests, reach us on Instagram at{" "}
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
