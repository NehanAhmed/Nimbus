"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Badge } from "@nimbus/ui/components/ui/badge";
import Link from "next/link";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "../landing/container";
import { Reveal } from "../landing/reveal";

const CAPTION = "text-[13px] text-ink-muted";

const FEATURES = [
  {
    label: "Live board",
    dot: "bg-accent-green",
    hoverBorder: "hover:border-accent-green/50",
    title: "Realtime board",
    body: "Move a card and everyone sees it — same moment, same screen. Presence, comments, and assignments sync over WebSockets without a refresh.",
    caption: "Synced over WebSockets, never a reload",
  },
  {
    label: "Workspaces",
    dot: "bg-accent-purple",
    hoverBorder: "hover:border-accent-purple/50",
    title: "Workspaces &amp; roles",
    body: "Every workspace is an isolated tenant with its own members and permissions. No shared state, no leakage.",
    caption: "Roles: owner · admin · member",
  },
  {
    label: "Issues",
    dot: "bg-accent-pink",
    hoverBorder: "hover:border-accent-pink/50",
    title: "Issue tracking &amp; search",
    body: "Every bug, task, and feature lives in one searchable backlog — found in a keystroke, not a meeting.",
    caption: "Full-text search across every issue",
  },
  {
    label: "Access",
    dot: "bg-accent-teal",
    hoverBorder: "hover:border-accent-teal/50",
    title: "Auth &amp; access control",
    body: "Session-based auth with rotating refresh tokens, scoped to each workspace. Who can see what stays explicit.",
    caption: "JWT access + rotating refresh",
  },
  {
    label: "Labels",
    dot: "bg-accent-orange",
    hoverBorder: "hover:border-accent-orange/50",
    title: "Labels &amp; filtering",
    body: "Color-coded labels keep the backlog scannable. Filter by label, status, or assignee in one click.",
    caption: "Color-coded and filterable",
  },
  {
    label: "Presence",
    dot: "bg-accent-sky",
    hoverBorder: "hover:border-accent-sky/50",
    title: "Presence &amp; notifications",
    body: "See who is online and who is viewing a card, and get mentioned the moment you are needed.",
    caption: "See who is viewing what",
  },
  {
    label: "Audit",
    dot: "bg-accent-green",
    hoverBorder: "hover:border-accent-green/50",
    title: "Activity log",
    body: "Every move, edit, and invite is recorded in the activity log, so teams can always answer who did what.",
    caption: "Every change, recorded",
  },
  {
    label: "Hosted",
    dot: "bg-accent-purple",
    hoverBorder: "hover:border-accent-purple/50",
    title: "Zero setup",
    body: "Sign up, sign in, and the board is live in minutes. Nothing to install, no server to run, no infrastructure to maintain.",
    caption: "Free forever, nothing to install",
  },
];

export function FeaturesContent() {
  const reduce = useReducedMotion();

  return (
    <section className="py-20 lg:py-28">
      <div className={container}>
        <Reveal className="max-w-[560px]">
          <Badge>The board</Badge>
          <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
            Eight capabilities, one quiet board.
          </h2>
          <p className="mt-4 text-base leading-[1.6] text-ink-muted">
            Each feature earns its place — nothing added for the sake of the
            changelog.
          </p>
        </Reveal>

        <div className="relative mt-12">
          <span
            aria-hidden
            className="pointer-events-none absolute -top-3 left-[3%] hidden size-2 rounded-full bg-accent-pink/40 md:block"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-[32%] right-[2%] hidden size-1.5 rounded-full bg-accent-teal/50 md:block"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-[24%] left-[9%] hidden size-1.5 rounded-full bg-accent-sky/40 md:block"
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature, index) => (
              <Reveal key={feature.title} delay={Math.min(index * 0.05, 0.3)}>
                <div
                  className={cn(
                    "group relative flex h-full flex-col gap-5 overflow-hidden rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                    feature.hoverBorder
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-x-0 top-0 h-1",
                      feature.dot
                    )}
                  />
                  <div className="flex items-center gap-2">
                    <motion.span
                      aria-hidden
                      className={cn("block size-2 rounded-full", feature.dot)}
                      animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
                      transition={
                        reduce
                          ? undefined
                          : {
                              duration: 2.4,
                              repeat: Infinity,
                              ease: "easeInOut",
                              delay: (index % 4) * 0.3,
                            }
                      }
                    />
                    <span className="font-sans text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                      {feature.label}
                    </span>
                  </div>
                  <h3 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.011em] text-ink">
                    {feature.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-ink-muted">
                    {feature.body}
                  </p>
                  <p className={cn(CAPTION, "mt-auto")}>{feature.caption}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.1}>
          <p className="mt-12 text-center font-sans text-[15px] text-ink-muted">
            Weigh Nimbus against the field:{" "}
            <Link
              href="/compare/nimbus-vs-jira"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Jira
            </Link>
            ,{" "}
            <Link
              href="/compare/nimbus-vs-linear"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Linear
            </Link>
            , and{" "}
            <Link
              href="/compare/nimbus-vs-trello"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Trello
            </Link>
            .
          </p>
        </Reveal>
      </div>
    </section>
  );
}
