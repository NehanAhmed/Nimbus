import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { PageHero } from "../../components/pages/page-hero";
import { container } from "../../components/landing/container";
import { Reveal } from "../../components/landing/reveal";
import { COMPARISONS } from "../../components/pages/comparison-data";
import { siteConfig } from "../../lib/site";

export const metadata: Metadata = {
  title: "Nimbus Alternatives — Honest Comparisons vs Jira, Linear, Trello",
  description:
    "Honest, dated comparisons of Nimbus against the other issue trackers — Jira, Linear, Trello, and more. If another tool fits better, the page says so.",
  alternates: {
    canonical: "/compare",
  },
};

const itemListJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Nimbus alternative comparisons",
  itemListElement: COMPARISONS.map((comparison, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "Article",
      name: `Nimbus vs ${comparison.competitor}`,
      description: comparison.description,
      url: `${siteConfig.url}/compare/${comparison.slug}`,
    },
  })),
};

export default function ComparePage() {
  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      <NavBar />
      <main>
        <PageHero
          badge="Compare"
          title="Nimbus vs the other issue trackers."
          description="Honest feature and pricing comparisons, updated August 2026. Nimbus is not the right fit for every team — and these pages say when that is true."
        />

        <section className="border-t border-hairline bg-canvas-soft py-20 lg:py-28">
          <div className={container}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {COMPARISONS.map((comparison, index) => (
                <Reveal
                  key={comparison.slug}
                  delay={Math.min(index * 0.05, 0.3)}
                >
                  <a
                    href={`/compare/${comparison.slug}`}
                    className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-shadow duration-300 hover:shadow-soft"
                  >
                    <h2 className="font-heading text-[18px] font-bold leading-[1.3] tracking-[-0.011em] text-ink">
                      Nimbus vs {comparison.competitor}
                    </h2>
                    <p className="text-[15px] leading-[1.6] text-ink-muted">
                      {comparison.description}
                    </p>
                    <p className="mt-auto font-sans text-[13px] font-semibold text-primary">
                      Read the comparison →
                    </p>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
