import { NavBar } from "../components/landing/nav-bar";
import { Hero } from "../components/landing/hero";
import { FeatureGrid } from "../components/landing/feature-grid";
import { Spotlight } from "../components/landing/spotlight";
import { HowItWorks } from "../components/landing/how-it-works";
import { CompareCard } from "../components/landing/compare-card";
import { ClosingCta } from "../components/landing/closing-cta";
import { Footer } from "../components/landing/footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <Hero />
        <FeatureGrid />
        <Spotlight />
        <HowItWorks />
        <CompareCard />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
