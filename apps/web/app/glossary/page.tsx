import type { Metadata } from "next";
import { cn } from "@nimbus/ui/lib/utils";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { PageHero } from "../../components/pages/page-hero";
import { container } from "../../components/landing/container";
import { Reveal } from "../../components/landing/reveal";
import { AccentDot } from "../../components/landing/accent-dot";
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

const ACCENTS = [
  { dot: "bg-accent-sky", hover: "hover:border-accent-sky/50" },
  { dot: "bg-accent-purple", hover: "hover:border-accent-purple/50" },
  { dot: "bg-accent-pink", hover: "hover:border-accent-pink/50" },
  { dot: "bg-accent-orange", hover: "hover:border-accent-orange/50" },
  { dot: "bg-accent-teal", hover: "hover:border-accent-teal/50" },
  { dot: "bg-accent-green", hover: "hover:border-accent-green/50" },
] as const;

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
                    className={cn(
                      "flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                      ACCENTS[index % ACCENTS.length]!.hover
                    )}
                  >
                    <AccentDot
                      className={ACCENTS[index % ACCENTS.length]!.dot}
                      delay={index * 0.3}
                    />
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
