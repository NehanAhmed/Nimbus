"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@nimbus/ui/lib/utils";
import { STATS } from "./faq-data";
import { Reveal } from "./reveal";
import { Float } from "./float";

const DECALS = [
  { className: "top-3 left-[3%] size-2 bg-accent-pink/40" },
  { className: "top-[58%] left-[7%] size-1.5 bg-accent-purple/40" },
  { className: "top-8 right-[4%] size-2.5 bg-accent-teal/40" },
  { className: "top-[68%] right-[3%] size-1.5 bg-accent-orange/40" },
  { className: "top-[48%] left-[47%] size-1.5 bg-accent-sky/40" },
];

export function Stats() {
  const reduce = useReducedMotion();

  return (
    <div className="relative">
      {DECALS.map((decal) => (
        <span
          key={decal.className}
          aria-hidden
          className={cn(
            "pointer-events-none absolute hidden rounded-full md:block",
            decal.className
          )}
        />
      ))}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((stat, index) => (
          <Reveal key={stat.value} delay={Math.min(index * 0.06, 0.24)} y={20}>
            <Float
              className="h-full"
              reduce={reduce}
              duration={4.4 + index * 0.5}
              delay={index * 0.35}
              distance={6 + index}
            >
              <div
                className={cn(
                  "relative flex h-full flex-col rounded-lg border border-hairline bg-card px-7 py-6 shadow-soft",
                  stat.rotate
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 rotate-[-4deg] rounded-[3px] shadow-soft",
                    stat.tape
                  )}
                />

                <motion.span
                  aria-hidden
                  className={cn("block size-2 rounded-full", stat.accent)}
                  animate={
                    reduce ? undefined : { opacity: [0.35, 1, 0.35] }
                  }
                  transition={
                    reduce
                      ? undefined
                      : {
                          duration: 3.2,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                />

                <p className="mt-3 font-heading text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-ink">
                  {stat.value}
                </p>
                <p className="mt-1 text-[13px] leading-[1.5] text-ink-muted">
                  {stat.label}
                </p>
                <span
                  className={cn(
                    "mt-4 inline-flex self-start items-center rounded-full px-2.5 py-1",
                    stat.chipBg
                  )}
                >
                  <span className="font-sans text-[11px] font-medium text-ink-secondary">
                    {stat.chip}
                  </span>
                </span>
              </div>
            </Float>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
