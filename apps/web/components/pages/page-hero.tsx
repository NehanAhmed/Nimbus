"use client";

import { useReducedMotion } from "framer-motion";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { container } from "../landing/container";
import { Float } from "../landing/float";
import { Reveal } from "../landing/reveal";

export function PageHero({
  badge,
  title,
  description,
}: {
  badge: string;
  title: string;
  description: string;
}) {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden pt-16 pb-14 lg:pt-24 lg:pb-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(70%_100%_at_50%_0%,oklch(0.5679_0.1824_254.27/0.06),transparent_70%)]"
      />

      <Float
        className="absolute top-16 left-[8%] hidden md:block xl:left-[15%]"
        duration={6}
        distance={8}
        reduce={reduce}
      >
        <span
          aria-hidden
          className="block size-2.5 rounded-full bg-accent-sky/60"
        />
      </Float>
      <Float
        className="absolute top-24 right-[9%] hidden md:block xl:right-[16%]"
        duration={7}
        delay={0.8}
        distance={7}
        reduce={reduce}
      >
        <span
          aria-hidden
          className="block size-2 rounded-full bg-accent-pink/50"
        />
      </Float>

      <span
        aria-hidden
        className="pointer-events-none absolute top-[38%] left-[4%] hidden size-1.5 rounded-full bg-accent-purple/40 md:block"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-[45%] right-[5%] hidden size-1.5 rounded-full bg-accent-teal/50 md:block"
      />

      <div
        className={`${container} relative flex flex-col items-center text-center`}
      >
        <Reveal>
          <Badge>{badge}</Badge>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-5 max-w-[20ch] font-heading text-[clamp(2.5rem,6vw,4.25rem)] font-bold leading-[1.05] tracking-[-0.035em] text-ink text-balance">
            {title}
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mt-5 max-w-[58ch] text-base leading-[1.6] text-ink-muted text-pretty lg:text-lg">
            {description}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
