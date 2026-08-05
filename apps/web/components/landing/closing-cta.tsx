"use client";

import { useReducedMotion } from "framer-motion";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { Button } from "@nimbus/ui/components/ui/button";
import { container } from "./container";
import { Reveal } from "./reveal";
import { PresenceChip } from "./presence-chip";
import { Avatar } from "./avatar";
import { Float } from "./float";

const GITHUB_URL = "https://github.com/NehanAhmed/Nimbus";

export function ClosingCta() {
  const reduce = useReducedMotion();

  return (
    <section
      id="get-started"
      className="relative overflow-hidden border-t border-hairline bg-canvas-soft"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-10 left-[8%] size-2.5 rounded-full bg-accent-sky/60"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-[38%] right-[7%] size-1.5 rounded-full bg-accent-purple/60"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-[22%] left-[12%] size-1.5 rounded-full bg-accent-teal/60"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute right-[20%] bottom-[14%] size-2 rounded-full bg-accent-pink/50"
      />

      <Float
        className="absolute top-24 left-[4%] hidden -rotate-3 md:block xl:left-[16%]"
        duration={5}
        distance={9}
        reduce={reduce}
      >
        <PresenceChip />
      </Float>
      <Float
        className="absolute top-14 right-[5%] hidden rotate-3 md:block xl:right-[17%]"
        duration={6}
        delay={0.8}
        distance={10}
        reduce={reduce}
      >
        <div className="flex items-center gap-2.5 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="size-2 rounded-full bg-accent-purple" />
          <p className="font-sans text-xs text-ink">Polish mobile boards</p>
          <Avatar initials="AK" size={20} />
        </div>
      </Float>
      <Float
        className="absolute right-[8%] bottom-24 hidden md:block xl:right-[18%]"
        duration={4.2}
        delay={1.6}
        distance={7}
        reduce={reduce}
      >
        <div className="flex items-center gap-2 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="flex size-4 items-center justify-center rounded-full bg-accent-green/15">
            <svg
              width="10"
              height="10"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden
              className="text-accent-green"
            >
              <path
                d="M2.5 7.5 L5.5 10.5 L11.5 3.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <p className="font-sans text-xs text-ink-muted">Sprint shipped</p>
        </div>
      </Float>

      <Reveal amount={0.2} className="relative">
        <div
          className={`${container} flex flex-col items-center py-24 text-center lg:py-32`}
        >
          <Reveal delay={0.05}>
            <Badge>
              <span className="block size-1.5 rounded-full bg-accent-teal" />
              Free to self-host
            </Badge>
          </Reveal>

          <Reveal delay={0.1}>
            <h2 className="mt-5 max-w-[18ch] font-heading text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink">
              Ship your first sprint today.
            </h2>
          </Reveal>

          <Reveal delay={0.15}>
            <p className="mt-5 max-w-[46ch] text-base leading-[1.6] text-ink-muted">
              Create a workspace and invite the team — the board is live the
              moment you open it.
            </p>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="mt-9">
              <Button asChild variant="pill" className="h-11 px-8 text-base">
                <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                  Get started
                </a>
              </Button>
            </div>
          </Reveal>
        </div>
      </Reveal>
    </section>
  );
}
