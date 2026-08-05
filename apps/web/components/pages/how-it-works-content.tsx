import { Badge } from "@nimbus/ui/components/ui/badge";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "../landing/container";
import { Reveal } from "../landing/reveal";

const CAPTION = "text-[13px] text-ink-muted";

const STEPS = [
  {
    title: "Create a workspace",
    body: "Spin up an isolated tenant with its own boards, members, and roles — in seconds, not sprints.",
    detail:
      "Boards, members, and roles all live inside it, so nothing ever leaks.",
  },
  {
    title: "Invite the team",
    body: "Send invites with the right role attached. Owner, admin, member — each scoped to what they need.",
    detail:
      "Access is right from day one, because the invite carries the role.",
  },
  {
    title: "Triage and assign",
    body: "Pull work into the backlog, tag and search it, then assign owners onto the live board.",
    detail: "Labels, search, and assignment turn a pile of notes into a plan.",
  },
  {
    title: "Ship",
    body: "Move cards through to done and watch it land on every screen in realtime — then start the next loop.",
    detail:
      "Every screen updates the moment a card moves. No refresh, no chasing.",
  },
];

export { STEPS };

const PERKS = [
  {
    title: "Zero setup",
    body: "Sign up, sign in, and the board is live. Nothing to install, nothing to run, nothing to maintain.",
  },
  {
    title: "Right-sized permissions",
    body: "Roles that match how teams actually work — no per-feature maze to configure.",
  },
  {
    title: "One source of truth",
    body: "The board is the plan. Standups, handoffs, and updates all read from it.",
  },
];

export function HowItWorksContent() {
  return (
    <>
      <section className="py-20 lg:py-28">
        <div className={container}>
          <Reveal className="max-w-[560px]">
            <Badge>Four steps</Badge>
            <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
              One loop, repeated every sprint.
            </h2>
            <p className="mt-4 text-base leading-[1.6] text-ink-muted">
              The same rhythm works for a team of two or a team of two hundred.
            </p>
          </Reveal>

          <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-14">
            {STEPS.map((step, index) => (
              <Reveal
                key={step.title}
                delay={0.1 + index * 0.08}
                y={12}
                className="relative"
              >
                <div className="flex items-start gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-card font-heading text-sm font-bold text-ink">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="pt-1">
                    <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-[52ch] text-[15px] leading-[1.6] text-ink-muted">
                      {step.body}
                    </p>
                    <p className={cn(CAPTION, "mt-2")}>{step.detail}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-20 lg:pb-28">
        <div className={container}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {PERKS.map((perk, index) => (
              <Reveal key={perk.title} delay={index * 0.07}>
                <div className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-7 transition-shadow duration-300 hover:shadow-soft">
                  <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                    {perk.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">
                    {perk.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
