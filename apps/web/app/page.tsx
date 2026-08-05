import { NavBar } from "../components/landing/nav-bar";
import { Hero } from "../components/landing/hero";
import { FeatureGrid } from "../components/landing/feature-grid";
import { Spotlight } from "../components/landing/spotlight";
import { HowItWorks } from "../components/landing/how-it-works";
import { CompareCard } from "../components/landing/compare-card";
import { FaqSection } from "../components/landing/faq-section";
import { ClosingCta } from "../components/landing/closing-cta";
import { Footer } from "../components/landing/footer";
import { FAQ_ITEMS } from "../components/landing/faq-data";

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <NavBar />
      <main>
        <Hero />
        <FeatureGrid />
        <Spotlight />
        <HowItWorks />
        <CompareCard />
        <FaqSection />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
