import { Button } from "@nimbus/ui/components/ui/button";
import { container } from "../landing/container";
import { Reveal } from "../landing/reveal";

const STEPS = [
  {
    title: "Create your account",
    body: "Sign up with your email and a password. No credit card, no trial timer, no surprises.",
    tag: "Under a minute",
  },
  {
    title: "Create a workspace",
    body: "Name it and invite the team. Invites carry the role — owner, admin, member — so access is right from day one.",
    tag: "Free forever",
  },
  {
    title: "Set up your board",
    body: "Add lists and cards, color-code with labels, and assign owners. The backlog stays searchable in a keystroke.",
    tag: "No setup",
  },
  {
    title: "Ship and repeat",
    body: "Move cards through to done and watch every screen update in realtime — then start the next loop.",
    tag: "Live in realtime",
  },
];

const NEXT = [
  {
    title: "Explore the features",
    body: "See how the realtime board, roles, and search fit together.",
    href: "/features",
    cta: "View features",
  },
  {
    title: "See how it works",
    body: "Walk the four-step loop from empty workspace to shipped.",
    href: "/how-it-works",
    cta: "How it works",
  },
  {
    title: "Weigh the alternatives",
    body: "Honest, dated comparisons against Jira, Linear, and Trello.",
    href: "/compare/nimbus-vs-jira",
    cta: "Compare tools",
  },
];

export function GetStartedContent() {
  return (
    <>
      <section className="py-20 lg:py-28">
        <div className={`${container} max-w-[760px]`}>
          <div className="flex flex-col gap-10">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delay={Math.min(index * 0.06, 0.3)}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
                  <div className="flex items-start gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-card font-heading text-sm font-bold text-ink">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="pt-1">
                      <h2 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                        {step.title}
                      </h2>
                      <p className="mt-2 max-w-[52ch] text-[15px] leading-[1.6] text-ink-muted">
                        {step.body}
                      </p>
                    </div>
                  </div>
                  <code className="shrink-0 self-start rounded-md border border-hairline bg-canvas-soft px-3 py-2 font-mono text-[13px] text-ink-secondary lg:self-center">
                    {step.tag}
                  </code>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-20 lg:pb-28">
        <div className={container}>
          <Reveal>
            <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              Next steps
            </h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            {NEXT.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.07}>
                <div className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-7 transition-shadow duration-300 hover:shadow-soft">
                  <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                    {item.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">
                    {item.body}
                  </p>
                  <Button variant="pill-secondary" size="sm" asChild className="mt-3 w-fit">
                    <a href={item.href}>{item.cta}</a>
                  </Button>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
