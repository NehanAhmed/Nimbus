import type { Metadata } from "next";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { Button } from "@nimbus/ui/components/ui/button";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "../../components/landing/container";
import { Reveal } from "../../components/landing/reveal";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { Spotlight } from "../../components/landing/spotlight";
import { AccentDot } from "../../components/landing/accent-dot";
import { PageHero } from "../../components/pages/page-hero";
import { siteConfig, registerUrl } from "../../lib/site";

export const metadata: Metadata = {
  title: "Contact — Nimbus Realtime Kanban Board",
  description:
    "Reach the Nimbus team — email for support, GitHub for issues and discussions, or connect on social. A real human reads every message.",
  alternates: {
    canonical: "/contact",
  },
};

const CHANNELS = [
  {
    title: "Email",
    body: "Bugs, feedback, or questions — the quickest way to reach a human.",
    href: `mailto:${siteConfig.email}`,
    cta: siteConfig.email,
  },
  {
    title: "GitHub",
    body: "Open an issue, ask in discussions, or contribute to the source.",
    href: siteConfig.github,
    cta: "NehanAhmed/Nimbus",
  },
  {
    title: "Social",
    body: "Follow the build on X, LinkedIn, and Instagram.",
    href: siteConfig.socials.x,
    cta: "@Nehanahmed988",
  },
];

const ACCENTS = [
  { dot: "bg-accent-sky", hover: "hover:border-accent-sky/50" },
  { dot: "bg-accent-purple", hover: "hover:border-accent-purple/50" },
  { dot: "bg-accent-pink", hover: "hover:border-accent-pink/50" },
  { dot: "bg-accent-orange", hover: "hover:border-accent-orange/50" },
  { dot: "bg-accent-teal", hover: "hover:border-accent-teal/50" },
  { dot: "bg-accent-green", hover: "hover:border-accent-green/50" },
] as const;

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Contact"
          title="Talk to a human."
          description="No ticket bots, no support tiers — every message lands with a real person who works on Nimbus."
        />

        <section className="pb-20 lg:pb-28">
          <div className={container}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {CHANNELS.map((channel, index) => (
                <Reveal key={channel.title} delay={Math.min(index * 0.06, 0.24)}>
                  <div
                    className={cn(
                      "flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                      ACCENTS[index % ACCENTS.length]!.hover
                    )}
                  >
                    <AccentDot
                      className={ACCENTS[index % ACCENTS.length]!.dot}
                      delay={index * 0.3}
                    />
                    <Badge>{channel.title}</Badge>
                    <p className="text-[15px] leading-[1.6] text-ink-muted">
                      {channel.body}
                    </p>
                    <div className="mt-auto pt-2">
                      <Button variant="outline" size="sm" asChild>
                        <a href={channel.href}>{channel.cta}</a>
                      </Button>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.12}>
              <p className="mt-10 text-center text-sm text-ink-muted">
                Prefer to browse instead? Start with the{" "}
                <a
                  href={registerUrl}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  quick start guide
                </a>{" "}
                or see the{" "}
                <a
                  href="/features"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  full feature list
                </a>
                .
              </p>
            </Reveal>
          </div>
        </section>

        <Spotlight />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
