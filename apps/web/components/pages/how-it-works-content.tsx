"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "../landing/container";
import { Reveal } from "../landing/reveal";
import { STEPS } from "./how-it-works-data";

const CAPTION = "text-[13px] text-ink-muted";

const PERKS = [
  {
    title: "Zero setup",
    body: "Sign up, sign in, and the board is live. Nothing to install, nothing to run, nothing to maintain.",
    dot: "bg-accent-teal",
    hoverBorder: "hover:border-accent-teal/50",
  },
  {
    title: "Right-sized permissions",
    body: "Roles that match how teams actually work — no per-feature maze to configure.",
    dot: "bg-accent-purple",
    hoverBorder: "hover:border-accent-purple/50",
  },
  {
    title: "One source of truth",
    body: "The board is the plan. Standups, handoffs, and updates all read from it.",
    dot: "bg-accent-green",
    hoverBorder: "hover:border-accent-green/50",
  },
];

export function HowItWorksContent() {
  const reduce = useReducedMotion();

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

          <div className="relative mt-14">
            <span
              aria-hidden
              className="pointer-events-none absolute -top-3 right-[5%] hidden size-2 rounded-full bg-accent-pink/40 md:block"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute top-[45%] left-[2%] hidden size-1.5 rounded-full bg-accent-teal/50 md:block"
            />

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-14">
              {STEPS.map((step, index) => (
                <Reveal
                  key={step.title}
                  delay={0.1 + index * 0.08}
                  y={12}
                  className="relative"
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={cn(
                        "relative flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-card font-heading text-sm font-bold text-ink transition-[border-color,box-shadow] duration-200 hover:shadow-soft",
                        step.hoverBorder
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                      <motion.span
                        aria-hidden
                        className={cn(
                          "absolute -top-0.5 -right-0.5 block size-2.5 rounded-full ring-2 ring-card",
                          step.dot
                        )}
                        animate={
                          reduce ? undefined : { opacity: [0.35, 1, 0.35] }
                        }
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
        </div>
      </section>

      <section className="pb-20 lg:pb-28">
        <div className={container}>
          <div className="relative">
            <span
              aria-hidden
              className="pointer-events-none absolute top-[20%] left-[3%] hidden size-1.5 rounded-full bg-accent-sky/40 md:block"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute right-[4%] -top-2 hidden size-2 rounded-full bg-accent-purple/40 md:block"
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {PERKS.map((perk, index) => (
                <Reveal key={perk.title} delay={index * 0.07}>
                  <div
                    className={cn(
                      "flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-7 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                      perk.hoverBorder
                    )}
                  >
                    <motion.span
                      aria-hidden
                      className={cn("block size-2 rounded-full", perk.dot)}
                      animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
                      transition={
                        reduce
                          ? undefined
                          : {
                              duration: 2.4,
                              repeat: Infinity,
                              ease: "easeInOut",
                              delay: index * 0.3,
                            }
                      }
                    />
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
        </div>
      </section>
    </>
  );
}
