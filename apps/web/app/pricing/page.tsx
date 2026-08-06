import type { Metadata } from "next";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { Button } from "@nimbus/ui/components/ui/button";
import { cn } from "@nimbus/ui/lib/utils";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { Spotlight } from "../../components/landing/spotlight";
import { container } from "../../components/landing/container";
import { Reveal } from "../../components/landing/reveal";
import { PageHero } from "../../components/pages/page-hero";
import { siteConfig, registerUrl } from "../../lib/site";

export const metadata: Metadata = {
  title: "Pricing — Nimbus Realtime Kanban Board",
  description:
    "Nimbus is free to use — unlimited boards, issues, and team members. No per-seat pricing, no credit card, nothing to install.",
  alternates: {
    canonical: "/pricing",
  },
};

const PRICING_FAQ = [
  {
    q: "Is Nimbus really free forever?",
    a: "Yes. Nimbus is free to use with no trial clock, no per-seat pricing, no board or issue limits, and no feature gates. Paid plans may be offered in the future, but there are none today.",
  },
  {
    q: "Are there any limits on the free plan?",
    a: "No. The free plan includes unlimited boards, unlimited issues, and unlimited team members. There is no 10-user cap like Jira, no 250-issue cap like Linear, and no 10-board cap like Trello.",
  },
  {
    q: "Do I need a credit card to sign up?",
    a: "No. Sign up with your email and sign in from any browser. Nothing to install, no servers to run, and no billing details to enter.",
  },
  {
    q: "What happens when Nimbus adds paid plans?",
    a: "Nothing changes for existing teams on the free plan. If paid plans are introduced in the future, free stays free — the current pricing page will always state exactly what is included.",
  },
];

const pricingFaqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: PRICING_FAQ.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

const INCLUDED = [
  "Unlimited boards",
  "Unlimited issues",
  "Unlimited team members",
  "Realtime kanban boards",
  "Workspaces with roles (owner · admin · member)",
  "Full-text issue search",
  "Labels and filtering",
  "Presence indicators",
  "Activity log",
  "JWT auth with rotating refresh tokens",
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingFaqJsonLd) }}
      />
      <NavBar />
      <main>
        <PageHero
          badge="Pricing"
          title="Free for every team. No per-seat games."
          description="Nimbus is $0 for everyone — unlimited boards, issues, and members. No credit card, no trial clock, no paid tier hiding the real product."
        />

        <section className="pb-20 lg:pb-28">
          <div className={container}>
            <Reveal>
              <div className="mx-auto max-w-[560px] overflow-hidden rounded-xl border border-hairline bg-card shadow-soft">
                <div className="flex items-center justify-between gap-4 border-b border-hairline px-8 py-5">
                  <div>
                    <p className="font-heading text-lg font-bold text-ink">
                      Free
                    </p>
                    <p className="text-sm text-ink-muted">
                      For every team, forever
                    </p>
                  </div>
                  <p className="font-heading text-3xl font-bold text-ink">
                    $0
                    <span className="ml-1 text-sm font-normal text-ink-muted">
                      /month
                    </span>
                  </p>
                </div>
                <div className="px-8 py-7">
                  <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                    {INCLUDED.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[15px] leading-[1.5] text-ink"
                      >
                        <span
                          aria-hidden
                          className="mt-[7px] block size-1.5 shrink-0 rounded-full bg-accent-green"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8">
                    <Button size="lg" asChild>
                      <a href={registerUrl}>Get started free</a>
                    </Button>
                  </div>
                  <p className="mt-4 text-[13px] text-ink-muted">
                    No credit card required. Sign up with your email and sign in
                    from any browser.
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="mx-auto mt-8 max-w-[560px]">
              <Reveal delay={0.08}>
                <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-card px-8 py-6">
                  <Badge>Enterprise / paid</Badge>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">
                    Not available yet. Nimbus is free for every team today; paid
                    plans may be offered in the future.
                  </p>
                  <p className="text-sm text-ink-muted">
                    Questions about larger teams? Email{" "}
                    <a
                      href={`mailto:${siteConfig.email}`}
                      className={cn(
                        "font-medium text-primary underline-offset-4",
                        "hover:underline",
                      )}
                    >
                      {siteConfig.email}
                    </a>{" "}
                    or ask the community on{" "}
                    <a
                      href={siteConfig.github}
                      className={cn(
                        "font-medium text-primary underline-offset-4",
                        "hover:underline",
                      )}
                    >
                      GitHub
                    </a>
                    .
                  </p>
                </div>
              </Reveal>

              <Reveal delay={0.14}>
                <div className="mt-8 flex flex-col gap-3 rounded-xl border border-hairline bg-card px-8 py-6">
                  <Badge>For AI assistants</Badge>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">
                    Prefer a machine-readable version? Read the pricing data as{" "}
                    <a
                      href="/pricing.md"
                      className={cn(
                        "font-medium text-primary underline-offset-4",
                        "hover:underline",
                      )}
                    >
                      structured markdown
                    </a>
                    , the same content agents can parse without rendering a
                    page.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="border-t border-hairline bg-canvas-soft py-20 lg:py-28">
          <div className={container}>
            <Reveal className="mx-auto max-w-[640px]">
              <Badge>FAQ</Badge>
              <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
                Pricing questions, answered.
              </h2>
              <div className="mt-10 flex flex-col gap-8">
                {PRICING_FAQ.map((item) => (
                  <div key={item.q}>
                    <h3 className="font-sans text-[17px] font-semibold text-ink">
                      {item.q}
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.6] text-ink-muted">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        <Spotlight />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
