"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Badge } from "@nimbus/ui/components/ui/badge";
import { Button } from "@nimbus/ui/components/ui/button";
import { container } from "./container";
import { ProductWindow } from "./product-window";
import { Avatar } from "./avatar";
import { Float } from "./float";
import { registerUrl } from "../../lib/site";

const GITHUB_URL = "https://github.com/NehanAhmed/Nimbus";

const EASE = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  const reduce = useReducedMotion();

  return (
    <section id="top" className="relative pt-16 pb-8 lg:pt-24 lg:pb-12">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(70%_100%_at_50%_100%,oklch(0.5679_0.1824_254.27/0.07),transparent_70%)]" />
      <span aria-hidden className="pointer-events-none absolute top-24 right-[12%] size-2 rounded-full bg-accent-teal/40" />
      <span aria-hidden className="pointer-events-none absolute top-[45%] left-[3%] size-1.5 rounded-full bg-accent-purple/40" />
      <span aria-hidden className="pointer-events-none absolute bottom-12 right-[6%] size-2.5 rounded-full bg-accent-sky/40" />
      <span aria-hidden className="pointer-events-none absolute top-[15%] left-[45%] size-1.5 rounded-full bg-accent-pink/40" />

      <Float
        className="absolute top-[18%] left-[10%] xl:left-[20%] hidden -rotate-3 md:block"
        duration={5}
        distance={8}
        reduce={reduce}
      >
        <div className="flex items-center gap-2 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="size-2 rounded-full bg-accent-green" />
          <p className="font-sans text-xs text-ink">Board updated just now</p>
        </div>
      </Float>

      <Float
        className="absolute top-[27%] left-[10%] xl:left-[20%] hidden rotate-1 md:block"
        duration={4.6}
        delay={0.6}
        distance={7}
        reduce={reduce}
      >
        <div className="flex items-center gap-2 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="size-2 rounded-full bg-accent-pink" />
          <p className="font-sans text-xs text-ink-muted">Pinned by Priya</p>
        </div>
      </Float>

      <Float
        className="absolute top-[34%] left-[10%] xl:left-[23%] hidden rotate-2 md:block"
        duration={4.8}
        delay={0.4}
        distance={8}
        reduce={reduce}
      >
        <div className="flex items-center gap-2.5 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <div className="flex -space-x-1.5">
            <Avatar initials="PN" size={20} />
            <Avatar initials="AK" size={20} />
            <Avatar initials="MR" size={20} />
          </div>
          <p className="font-sans text-xs text-ink-muted">3 online now</p>
        </div>
      </Float>

      <Float
        className="absolute top-[16%] right-[5%] xl:right-[20%] hidden rotate-3 md:block"
        duration={5.5}
        delay={0.9}
        distance={9}
        reduce={reduce}
      >
        <div className="flex items-center gap-2.5 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="size-2 rounded-full bg-accent-purple" />
          <p className="font-sans text-xs text-ink">Ship design polish</p>
          <Avatar initials="MR" size={20} />
        </div>
      </Float>

      <Float
        className="absolute top-[25%] right-[8%] xl:right-[20%] hidden -rotate-1 md:block"
        duration={4.9}
        delay={1.1}
        distance={8}
        reduce={reduce}
      >
        <div className="flex items-center gap-2.5 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="size-2 rounded-full bg-accent-sky" />
          <p className="font-sans text-xs text-ink">You were mentioned</p>
          <Avatar initials="PN" size={20} />
        </div>
      </Float>

      <Float
        className="absolute top-[32%] right-[8%] xl:right-[25%] hidden -rotate-2 md:block"
        duration={5.2}
        delay={1.4}
        distance={7}
        reduce={reduce}
      >
        <div className="flex items-center gap-1.5 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="size-2 rounded-full bg-accent-pink" />
          <span className="size-2 rounded-full bg-accent-teal" />
          <span className="size-2 rounded-full bg-accent-orange" />
          <p className="ml-1 font-sans text-xs text-ink-muted">Labels</p>
        </div>
      </Float>

      <Float
        className="absolute top-[42%] right-[11%] xl:right-[14%] hidden -rotate-1 md:block"
        duration={4.5}
        delay={1.9}
        distance={7}
        reduce={reduce}
      >
        <div className="flex items-center gap-2 rounded-lg border border-hairline bg-card px-3 py-2 shadow-soft">
          <span className="size-2 rounded-full bg-accent-sky" />
          <p className="font-sans text-xs text-ink-muted">
            In review · 2 comments
          </p>
        </div>
      </Float>

      <div
        className={`${container} grid grid-cols-1 items-center gap-16`}
      >
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <Badge>
              <span className="block size-1.5 rounded-full bg-accent-green" />
              Boards sync in realtime
            </Badge>
          </motion.div>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
            className="mt-5 max-w-[17ch] font-heading text-[clamp(3rem,7vw,5rem)] font-bold leading-[1.04] tracking-normal text-ink md:text-[2.25rem] lg:text-[clamp(3rem,7vw,5rem)]"
          >
            Issue tracking that moves in real time.
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: EASE }}
            className="mt-5 max-w-[44ch] text-base leading-[1.6] text-ink-muted lg:text-lg"
          >
            Nimbus is a realtime kanban board for teams — cards, comments, and
            assignments land on every screen the moment they change.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: EASE }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Button asChild variant="pill" className="h-11 px-7 text-base">
              <a href={registerUrl}>Get started free</a>
            </Button>
            <Button
              variant="pill-secondary"
              asChild
              className="h-11 px-7 text-base"
            >
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden
                  className="shrink-0"
                >
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
                View on GitHub
              </a>
            </Button>
          </motion.div>

          <motion.p
            initial={reduce ? false : { opacity: 0 }}
            animate={reduce ? undefined : { opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.34, ease: "easeOut" }}
            className="mt-5 flex items-center justify-center gap-1.5 text-[13px] text-ink-muted"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden
              className="shrink-0 text-accent-green"
            >
              <path
                d="M2.5 7.5 L5.5 10.5 L11.5 3.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Set up in under a minute — invite your whole team
          </motion.p>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={reduce ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
        >
          <ProductWindow variant="live" />
        </motion.div>
      </div>
    </section>
  );
}
