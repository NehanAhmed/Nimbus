import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { PageHero } from "../../components/pages/page-hero";
import { HowItWorksContent } from "../../components/pages/how-it-works-content";

export const metadata: Metadata = {
  title: "How it works — Nimbus",
  description:
    "Create a workspace, invite the team, triage and assign, ship. Nimbus fits the same four-step loop from sprint to sprint.",
};

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="How it works"
          title="From empty workspace to shipped."
          description="Four steps, one loop — set up the tenant, bring the team in, triage the backlog, ship."
        />
        <HowItWorksContent />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
