import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { Spotlight } from "../../components/landing/spotlight";
import { PageHero } from "../../components/pages/page-hero";
import { FeaturesContent } from "../../components/pages/features-content";

export const metadata: Metadata = {
  title: "Features — Nimbus Realtime Kanban Board",
  description:
    "A realtime kanban board, workspaces with roles, full-text issue search, labels, presence, and an activity log. One quiet board for the whole team.",
  alternates: {
    canonical: "/features",
  },
};

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Features"
          title="Built for shipping, not for configuration."
          description="Realtime kanban, workspaces with roles, full-text search, labels, presence, and an activity log — the plumbing is handled so the board stays the focus."
        />
        <FeaturesContent />
        <Spotlight />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
