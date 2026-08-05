import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NavBar } from "../../../components/landing/nav-bar";
import { Footer } from "../../../components/landing/footer";
import { ClosingCta } from "../../../components/landing/closing-cta";
import { PageHero } from "../../../components/pages/page-hero";
import { ComparisonContent } from "../../../components/pages/comparison-content";
import { container } from "../../../components/landing/container";
import { Reveal } from "../../../components/landing/reveal";
import {
  COMPARISONS,
  getComparison,
} from "../../../components/pages/comparison-data";
import { siteConfig } from "../../../lib/site";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return COMPARISONS.map((comparison) => ({ slug: comparison.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const comparison = getComparison(slug);

  if (!comparison) {
    return {};
  }

  const title = `Nimbus vs ${comparison.competitor} (${comparison.updatedIso.slice(0, 4)}) — Free Realtime Kanban Alternative`;
  const description = comparison.description;

  return {
    title,
    description,
    alternates: {
      canonical: `/compare/${comparison.slug}`,
    },
  };
}

export default async function ComparisonPage({ params }: PageProps) {
  const { slug } = await params;
  const comparison = getComparison(slug);

  if (!comparison) {
    notFound();
  }

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: comparison.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `Nimbus vs ${comparison.competitor}`,
    description: comparison.description,
    datePublished: comparison.updatedIso,
    dateModified: comparison.updatedIso,
    mainEntityOfPage: `${siteConfig.url}/compare/${comparison.slug}`,
    author: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };

  const comparisonJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Nimbus vs ${comparison.competitor} feature comparison`,
    itemListElement: comparison.rows.map((row, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Thing",
        name: row.criterion,
        description: `Nimbus: ${row.nimbus} — ${comparison.competitor}: ${row.competitor}`,
      },
    })),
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
        name: "Compare",
        item: `${siteConfig.url}/compare`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `Nimbus vs ${comparison.competitor}`,
        item: `${siteConfig.url}/compare/${comparison.slug}`,
      },
    ],
  };

  const otherComparisons = COMPARISONS.filter(
    (other) => other.slug !== comparison.slug,
  );

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(comparisonJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <NavBar />
      <main>
        <nav aria-label="Breadcrumb" className={`${container} pt-10 lg:pt-14`}>
          <ol className="flex flex-wrap items-center gap-1.5 font-sans text-[13px] text-ink-muted">
            <li>
              <Link href="/" className="transition-colors hover:text-ink">
                Home
              </Link>
            </li>
            <li aria-hidden>·</li>
            <li>
              <Link href="/compare" className="transition-colors hover:text-ink">
                Compare
              </Link>
            </li>
            <li aria-hidden>·</li>
            <li aria-current="page" className="text-ink">
              Nimbus vs {comparison.competitor}
            </li>
          </ol>
        </nav>
        <PageHero
          badge={comparison.badge}
          title={comparison.title}
          description={comparison.description}
        />
        <ComparisonContent comparison={comparison} />

        <section className="border-t border-hairline bg-canvas-soft py-20 lg:py-28">
          <div className={container}>
            <Reveal>
              <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
                More comparisons
              </h2>
              <p className="mt-4 max-w-[560px] text-base leading-[1.6] text-ink-muted">
                See how Nimbus stacks up against the other issue trackers.
              </p>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {otherComparisons.map((other, index) => (
                <Reveal key={other.slug} delay={Math.min(index * 0.05, 0.3)}>
                  <a
                    href={`/compare/${other.slug}`}
                    className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-shadow duration-300 hover:shadow-soft"
                  >
                    <h3 className="font-heading text-[18px] font-bold leading-[1.3] tracking-[-0.011em] text-ink">
                      Nimbus vs {other.competitor}
                    </h3>
                    <p className="text-[15px] leading-[1.6] text-ink-muted">
                      {other.description}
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
