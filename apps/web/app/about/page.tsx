import type { Metadata } from "next";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "../../components/landing/container";
import { Reveal } from "../../components/landing/reveal";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { ClosingCta } from "../../components/landing/closing-cta";
import { Spotlight } from "../../components/landing/spotlight";
import { AccentDot } from "../../components/landing/accent-dot";
import { PageHero } from "../../components/pages/page-hero";
import { siteConfig } from "../../lib/site";

export const metadata: Metadata = {
  title: "About — Nimbus Realtime Kanban Board",
  description:
    "Nimbus is a free, open-source realtime kanban issue tracker. No per-seat pricing, no data silos, no feature bloat — one quiet board for the whole team.",
  alternates: {
    canonical: "/about",
  },
};

const PRINCIPLES = [
  {
    title: "Free is a feature",
    body: "Issue tracking should not be priced per seat. Nimbus is free for every team — unlimited boards, issues, and members.",
  },
  {
    title: "Realtime by default",
    body: "A board everyone can see move is the whole point. Presence, comments, and assignments sync over WebSockets without a refresh.",
  },
  {
    title: "Quiet by design",
    body: "Every feature earns its place. No popups, no upsells, no changelog chasing — just the board and the work.",
  },
  {
    title: "Open source",
    body: "Nimbus is built in the open on GitHub. You can read the source, file an issue, or contribute to the roadmap.",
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

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="About"
          title="A realtime kanban board, built in the open."
          description="Nimbus is a free, open-source issue tracker for teams that want to ship — without paying per seat or living inside a sales funnel."
        />

        <section className="pb-20 lg:pb-28">
          <div className={container}>
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
              <Reveal>
                <div className="max-w-[560px]">
                  <Badge>Why Nimbus</Badge>
                  <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
                    Issue tracking should be boring to pay for.
                  </h2>
                  <p className="mt-4 text-base leading-[1.7] text-ink-muted">
                    Most issue trackers started as a spreadsheet in a company
                    that needed an enterprise quarter. The result: per-seat
                    pricing, feature bloat, and a board that feels like
                    someone else&apos;s product.
                  </p>
                  <p className="mt-4 text-base leading-[1.7] text-ink-muted">
                    Nimbus starts from the other end. Boards, cards, comments,
                    and assignments sync to every screen in real time — free
                    for every team, with nothing to install and no per-seat
                    pricing. It is an issue tracker the way a whiteboard is a
                    whiteboard: everyone can use it, and the work is what
                    matters.
                  </p>
                </div>
              </Reveal>

              <div className="flex flex-col gap-4">
                {PRINCIPLES.map((principle, index) => (
                  <Reveal key={principle.title} delay={Math.min(index * 0.06, 0.24)}>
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
                      <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.011em] text-ink">
                        {principle.title}
                      </h3>
                      <p className="text-[15px] leading-[1.6] text-ink-muted">
                        {principle.body}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>

            <Reveal delay={0.1}>
              <div className="mt-16 rounded-xl border border-hairline bg-card px-8 py-7">
                <Badge>Maintained by</Badge>
                <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.7] text-ink-muted">
                  Nimbus is maintained by{" "}
                  <a
                    href={siteConfig.socials.github}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Nehan Ahmed
                  </a>{" "}
                  and is open source under the MIT license. The full source is
                  available on{" "}
                  <a
                    href={siteConfig.github}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    GitHub
                  </a>{" "}
                  — read it, run it, or contribute to it.
                </p>
              </div>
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
