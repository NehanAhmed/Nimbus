import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { Spotlight } from "../../components/landing/spotlight";
import { PageHero } from "../../components/pages/page-hero";
import { FeaturesContent } from "../../components/pages/features-content";

export const metadata: Metadata = {
  title: "Features — Nimbus",
  description:
    "A realtime kanban board, workspaces with roles, issue search, labels, presence, and an activity log — one quiet board for the whole team.",
};

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Features"
          title="Everything a team needs to track work."
          description="One board for planning, tracking, and shipping — with the plumbing handled."
        />
        <FeaturesContent />
        <Spotlight />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
