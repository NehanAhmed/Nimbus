import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { PageHero } from "../../components/pages/page-hero";
import { container } from "../../components/landing/container";
import { Reveal } from "../../components/landing/reveal";
import { GLOSSARY_TERMS } from "../../components/pages/glossary-data";
import { siteConfig } from "../../lib/site";

export const metadata: Metadata = {
  title: "Kanban & Agile Glossary — Nimbus",
  description:
    "Plain-language definitions of kanban, agile, scrum, sprints, backlogs, WIP limits, burndown charts, and every term your team actually uses.",
  alternates: {
    canonical: "/glossary",
  },
};

const itemListJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Nimbus glossary of kanban and agile terms",
  itemListElement: GLOSSARY_TERMS.map((term, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "DefinedTerm",
      name: term.term,
      description: term.definition,
      url: `${siteConfig.url}/glossary/${term.slug}`,
      inDefinedTermSet: {
        "@type": "DefinedTermSet",
        name: "Nimbus glossary",
        url: `${siteConfig.url}/glossary`,
      },
    },
  })),
};

const SORTED_TERMS = [...GLOSSARY_TERMS].sort((a, b) =>
  a.term.localeCompare(b.term),
);

export default function GlossaryPage() {
  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      <NavBar />
      <main>
        <PageHero
          badge="Glossary"
          title="Kanban, agile, and scrum, in plain language."
          description="Every term your team actually uses — kanban boards, sprints, WIP limits, burndown charts — defined without the jargon."
        />

        <section className="border-t border-hairline bg-canvas-soft py-20 lg:py-28">
          <div className={container}>
            <Reveal>
              <p className="font-sans text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                A–Z
              </p>
            </Reveal>
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {SORTED_TERMS.map((term, index) => (
                <Reveal key={term.slug} delay={Math.min(index * 0.04, 0.3)}>
                  <a
                    href={`/glossary/${term.slug}`}
                    className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-shadow duration-300 hover:shadow-soft"
                  >
                    <h2 className="font-heading text-[18px] font-bold leading-[1.3] tracking-[-0.011em] text-ink">
                      {term.term}
                    </h2>
                    <p className="text-[15px] leading-[1.6] text-ink-muted">
                      {term.definition}
                    </p>
                    <p className="mt-auto font-sans text-[13px] font-semibold text-primary">
                      Read the definition →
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
