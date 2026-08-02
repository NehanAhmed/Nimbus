import { Nav } from "../components/landing/nav";
import { Hero } from "../components/landing/hero";
import { LogoStrip } from "../components/landing/logo-strip";
import { Features } from "../components/landing/features";
import { HowItWorks } from "../components/landing/how-it-works";
import { Testimonials } from "../components/landing/testimonials";
import { CTABand } from "../components/landing/cta-band";
import { Footer } from "../components/landing/footer";
import Navbar from "../components/landing2/navbar";

export default function Home() {
  return (
    <div className="min-h-screen bg-bg">
      {/* <Nav />
      <Hero />
      <LogoStrip />
      <Features />
      <HowItWorks />
      <Testimonials />
      <CTABand />
      <Footer /> */}

      <Navbar  />
    </div>
  );
}
