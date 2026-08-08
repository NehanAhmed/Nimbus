"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "./container";
import { EASE } from "./motion";
import { Reveal } from "./reveal";

const STEPS = [
  {
    title: "Create a workspace",
    body: "Spin up an isolated tenant with its own boards, members, and roles — in seconds, not sprints.",
    dot: "bg-accent-sky",
  },
  {
    title: "Invite the team",
    body: "Send invites with the right role attached. Owner, admin, member — each scoped to what they need.",
    dot: "bg-accent-purple",
  },
  {
    title: "Triage and assign",
    body: "Pull work into the backlog, tag and search it, then assign owners onto the live board.",
    dot: "bg-accent-orange",
  },
  {
    title: "Ship",
    body: "Move cards through to done and watch it land on every screen in realtime — then start the next loop.",
    dot: "bg-accent-green",
  },
];

export function HowItWorks() {
  const reduce = useReducedMotion();

  return (
    <section id="how-it-works" className="py-20 lg:py-28">
      <div className={container}>
        <Reveal className="max-w-[560px]">
          <Badge>How it works</Badge>
          <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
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
            transition={{ duration: 0.8, ease: EASE }}
          />
          <motion.div
            aria-hidden
            className="absolute left-0 right-0 top-5 hidden h-px bg-hairline lg:block"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={reduce ? undefined : { scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: EASE }}
          />

          {!reduce && (
            <motion.span
              aria-hidden
              className="absolute left-5 top-0 z-10 hidden size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-purple/80 lg:hidden"
              animate={{ top: ["0%", "100%"] }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
                repeatDelay: 0.8,
              }}
            />
          )}
          {!reduce && (
            <motion.span
              aria-hidden
              className="absolute top-5 left-0 z-10 hidden size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-purple/80 lg:block"
              animate={{ left: ["0%", "100%"] }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
                repeatDelay: 0.8,
              }}
            />
          )}

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <Reveal
                key={step.title}
                delay={0.15 + index * 0.09}
                y={12}
                className="relative"
              >
                <motion.div
                  className="flex items-start gap-4 lg:flex-col lg:gap-5"
                  whileHover={reduce ? undefined : { y: -4 }}
                  transition={{ type: "spring", stiffness: 320, damping: 26 }}
                >
                  <motion.span
                    className="relative flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-card font-heading text-sm font-bold text-ink"
                    animate={{ scale: 1, rotate: 0 }}
                    whileHover={
                      reduce
                        ? undefined
                        : { scale: [1, 1.12, 1], rotate: [0, -4, 4, 0] }
                    }
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                  >
                    {String(index + 1).padStart(2, "0")}
                    <motion.span
                      aria-hidden
                      className={cn(
                        "absolute -top-0.5 -right-0.5 block size-2.5 rounded-full ring-2 ring-card",
                        step.dot
                      )}
                      animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
                      transition={
                        reduce
                          ? undefined
                          : {
                              duration: 2.2,
                              repeat: Infinity,
                              ease: "easeInOut",
                              delay: index * 0.25,
                            }
                      }
                    />
                  </motion.span>
                  <div className="pt-1 lg:pt-0">
                    <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-[34ch] text-[15px] leading-[1.6] text-ink-muted">
                      {step.body}
                    </p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
