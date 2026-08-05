import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { PageHero } from "../../components/pages/page-hero";
import { GetStartedContent } from "../../components/pages/get-started-content";

export const metadata: Metadata = {
  title: "Get started — Nimbus",
  description:
    "Self-host Nimbus in five steps — clone the repo, install, configure, apply the schema, and start the stack. Your board is live in minutes.",
};

export default function GetStartedPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Get started"
          title="Set up Nimbus in under a minute."
          description="Self-host on your own Postgres, or run it locally first — everything you need is on GitHub."
        />
        <GetStartedContent />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
