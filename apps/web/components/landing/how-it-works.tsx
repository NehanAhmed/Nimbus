"use client";

import { motion, useReducedMotion } from "framer-motion";
import { container } from "./container";
import { Reveal } from "./reveal";

const STEPS = [
  {
    title: "Create a workspace",
    body: "Spin up an isolated tenant with its own boards, members, and roles — in seconds, not sprints.",
  },
  {
    title: "Invite the team",
    body: "Send invites with the right role attached. Owner, admin, member — each scoped to what they need.",
  },
  {
    title: "Triage and assign",
    body: "Pull work into the backlog, tag and search it, then assign owners onto the live board.",
  },
  {
    title: "Ship",
    body: "Move cards through to done and watch it land on every screen in realtime — then start the next loop.",
  },
];

export function HowItWorks() {
  const reduce = useReducedMotion();

  return (
    <section id="how-it-works" className="py-20 lg:py-28">
      <div className={container}>
        <Reveal className="max-w-[560px]">
          <h2 className="font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
            From empty workspace to shipped.
          </h2>
          <p className="mt-4 text-base leading-[1.6] text-ink-muted">
            Four steps, one loop — set up the tenant, bring the team in, triage
            the backlog, ship.
          </p>
        </Reveal>

        <div className="relative mt-14">
          <motion.div
            aria-hidden
            className="absolute left-5 top-0 h-full w-px -translate-x-1/2 bg-hairline lg:hidden"
            initial={reduce ? false : { scaleY: 0 }}
            whileInView={reduce ? undefined : { scaleY: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.div
            aria-hidden
            className="absolute left-0 right-0 top-5 hidden h-px bg-hairline lg:block"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={reduce ? undefined : { scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          />

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <Reveal
                key={step.title}
                delay={0.15 + index * 0.09}
                y={12}
                className="relative"
              >
                <div className="flex items-start gap-4 lg:flex-col lg:gap-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-card font-heading text-sm font-bold text-ink">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="pt-1 lg:pt-0">
                    <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-[34ch] text-[15px] leading-[1.6] text-ink-muted">
                      {step.body}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
