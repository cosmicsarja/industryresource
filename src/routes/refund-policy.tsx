import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/components/floating-instagram";

export const Route = createFileRoute("/refund-policy")({
  head: () => ({
    meta: [
      { title: "Refund Policy | IndustryResource" },
      { name: "description", content: "Refund and cancellation policy draft for IndustryResource.in." },
      { property: "og:url", content: "https://www.industryresource.in/refund-policy" },
    ],
    links: [{ rel: "canonical", href: "https://www.industryresource.in/refund-policy" }],
  }),
  component: RefundPolicyPage,
});

function RefundPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar />
      <main className="ir-container flex-1 py-8">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Refund policy" }]} />
        <article className="mt-4 max-w-3xl rounded-[6px] border border-border bg-surface p-6 md:p-8 space-y-4">
          <div className="inline-flex rounded-[4px] border border-premium/25 bg-premium-bg px-2.5 py-1 text-[13px] font-semibold text-premium">
            Placeholder draft — owner legal review required before launch
          </div>
          <h1 className="font-display text-3xl font-bold text-primary">Refund &amp; cancellation policy</h1>
          <p className="text-sm text-muted-text">Last updated: Placeholder date</p>
          <p className="text-sm text-ink leading-relaxed">
            This placeholder outlines how cancellations and refunds should be handled for paid supplier plans and online
            marketplace orders paid through Razorpay. Please have your legal advisor confirm timelines, GST handling,
            and dispute terms before accepting live payments.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">1. Supplier subscription plans</h2>
          <p className="text-sm text-ink leading-relaxed">
            Placeholder: define whether annual listing subscriptions are refundable within 7 days of activation or
            non-refundable after listing promotion begins.
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">2. Machine &amp; material orders</h2>
          <p className="text-sm text-ink leading-relaxed">
            Placeholder: define cancellation cut-off prior to dispatch, inspection rules, and Razorpay refund processing
            window (typically 5–7 business days).
          </p>
          <h2 className="font-display text-lg font-semibold text-ink pt-2">3. Support</h2>
          <p className="text-sm text-ink leading-relaxed">
            Message us on Instagram at{" "}
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link hover:underline"
            >
              {INSTAGRAM_HANDLE}
            </a>{" "}
            with your order ID.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
