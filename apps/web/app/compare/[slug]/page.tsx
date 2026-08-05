import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NavBar } from "../../../components/landing/nav-bar";
import { Footer } from "../../../components/landing/footer";
import { ClosingCta } from "../../../components/landing/closing-cta";
import { PageHero } from "../../../components/pages/page-hero";
import { ComparisonContent } from "../../../components/pages/comparison-content";
import { COMPARISONS, getComparison } from "../../../components/pages/comparison-data";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return COMPARISONS.map((comparison) => ({ slug: comparison.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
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

  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <NavBar />
      <main>
        <PageHero badge={comparison.badge} title={comparison.title} description={comparison.description} />
        <ComparisonContent comparison={comparison} />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
