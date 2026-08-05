import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NavBar } from "../../../components/landing/nav-bar";
import { Footer } from "../../../components/landing/footer";
import { ClosingCta } from "../../../components/landing/closing-cta";
import { PageHero } from "../../../components/pages/page-hero";
import { container } from "../../../components/landing/container";
import { Reveal } from "../../../components/landing/reveal";
import {
  GLOSSARY_TERMS,
  getGlossaryTerm,
} from "../../../components/pages/glossary-data";
import { siteConfig } from "../../../lib/site";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return GLOSSARY_TERMS.map((term) => ({ slug: term.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const term = getGlossaryTerm(slug);

  if (!term) {
    return {};
  }

  return {
    title: `${term.title} (2026) — Nimbus Glossary`,
    description: term.description,
    alternates: {
      canonical: `/glossary/${term.slug}`,
    },
  };
}

export default async function GlossaryTermPage({ params }: PageProps) {
  const { slug } = await params;
  const term = getGlossaryTerm(slug);

  if (!term) {
    notFound();
  }

  const definedTermJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${siteConfig.url}/glossary/${term.slug}`,
    url: `${siteConfig.url}/glossary/${term.slug}`,
    name: term.title,
    description: term.description,
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntity: {
      "@type": "DefinedTerm",
      termCode: term.slug,
      name: term.term,
      description: term.definition,
      inDefinedTermSet: {
        "@type": "DefinedTermSet",
        name: "Nimbus glossary",
        url: `${siteConfig.url}/glossary`,
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteConfig.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Glossary",
        item: `${siteConfig.url}/glossary`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: term.term,
        item: `${siteConfig.url}/glossary/${term.slug}`,
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: term.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const relatedTerms = term.related
    .map((relatedSlug) => getGlossaryTerm(relatedSlug))
    .filter((relatedTerm) => relatedTerm !== undefined);

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <NavBar />
      <main>
        <PageHero
          badge="Glossary"
          title={term.title}
          description={term.description}
        />

        <section className="border-t border-hairline bg-canvas-soft py-20 lg:py-28">
          <div
            className={`${container} grid grid-cols-1 gap-16 lg:grid-cols-[minmax(0,1fr)_300px]`}
          >
            <div className="max-w-[640px]">
              <Reveal>
                <p className="text-lg leading-[1.7] text-ink">
                  {term.definition}
                </p>
              </Reveal>

              <div className="mt-12 flex flex-col gap-10">
                {term.sections.map((section) => (
                  <Reveal key={section.heading}>
                    <h2 className="font-heading text-[clamp(1.5rem,3vw,2rem)] font-bold leading-[1.15] tracking-[-0.02em] text-ink">
                      {section.heading}
                    </h2>
                    <p className="mt-4 text-[15px] leading-[1.7] text-ink-muted">
                      {section.body}
                    </p>
                  </Reveal>
                ))}
              </div>

              <Reveal>
                <div className="mt-12 rounded-lg border border-hairline bg-card p-6">
                  <p className="font-sans text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                    Nimbus
                  </p>
                  <p className="mt-3 text-[15px] leading-[1.7] text-ink">
                    {term.nimbus}
                  </p>
                </div>
              </Reveal>
            </div>

            <aside>
              <div className="lg:sticky lg:top-8">
                <Reveal>
                  <p className="font-sans text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                    Related terms
                  </p>
                  <div className="mt-4 flex flex-col gap-3">
                    {relatedTerms.map((relatedTerm) => (
                      <a
                        key={relatedTerm.slug}
                        href={`/glossary/${relatedTerm.slug}`}
                        className="rounded-lg border border-hairline bg-card px-4 py-3 font-sans text-sm font-semibold text-ink transition-shadow duration-300 hover:shadow-soft"
                      >
                        {relatedTerm.term}
                      </a>
                    ))}
                    <Link
                      href="/glossary"
                      className="rounded-lg border border-hairline bg-card px-4 py-3 font-sans text-sm font-semibold text-primary transition-shadow duration-300 hover:shadow-soft"
                    >
                      All glossary terms →
                    </Link>
                  </div>
                </Reveal>
              </div>
            </aside>
          </div>
        </section>

        <section className="border-t border-hairline py-20 lg:py-28">
          <div className={container}>
            <Reveal className="mx-auto max-w-[640px]">
              <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
                Frequently asked questions
              </h2>
              <div className="mt-10 flex flex-col gap-8">
                {term.faq.map((item) => (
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

        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
