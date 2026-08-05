import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { PageHero } from "../../components/pages/page-hero";
import { GetStartedContent } from "../../components/pages/get-started-content";

export const metadata: Metadata = {
  title: "Get Started — Sign Up for Nimbus in Minutes",
  description:
    "Sign up, sign in, and invite your team. Nimbus runs entirely in your browser, nothing to install and no server to run. Your realtime board is live in minutes.",
  alternates: {
    canonical: "/get-started",
  },
};

export default function GetStartedPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Get started"
          title="Start tracking in minutes, not weeks."
          description="Sign up, create a workspace, and invite the team. Everything runs in your browser — nothing to install, no server to run."
        />
        <GetStartedContent />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
