"use client";

import { Badge } from "@nimbus/ui/components/ui/badge";
import { cn } from "@nimbus/ui/lib/utils";
import { KANBAN } from "./data";
import { container } from "./container";
import { AccentDot } from "./accent-dot";
import { Reveal } from "./reveal";

const CAPTION = "text-[13px] text-ink-muted";

const CARD_ACCENTS = [
  { dot: "bg-accent-green", hover: "hover:border-accent-green/50" },
  { dot: "bg-accent-purple", hover: "hover:border-accent-purple/50" },
  { dot: "bg-accent-orange", hover: "hover:border-accent-orange/50" },
  { dot: "bg-accent-teal", hover: "hover:border-accent-teal/50" },
] as const;

function MiniBoard() {
  return (
    <div className="grid grid-cols-3 divide-x divide-hairline overflow-hidden rounded-lg border border-hairline bg-canvas-soft/60">
      {KANBAN.slice(0, 3).map((column) => (
        <div key={column.id} className="px-2.5 py-3">
          <div className="mb-2 flex items-center gap-1">
            <span className={cn("block size-1.5 rounded-full", column.dot)} />
            <span className="font-sans text-[10.5px] font-semibold text-ink">
              {column.label}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {column.issues.slice(0, 2).map((issue) => (
              <div
                key={issue.id}
                className="rounded-[5px] border border-hairline bg-card px-2 py-1.5"
              >
                <p className="font-sans text-[10.5px] font-medium leading-[1.35] text-ink">
                  {issue.title}
                </p>
                <p className="mt-0.5 font-sans text-[9.5px] text-ink-faint">
                  {issue.id}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function FeatureGrid() {
  return (
    <section id="features" className="py-20 lg:py-28">
      <div className={container}>
        <Reveal className="max-w-[560px]">
          <Badge>Features</Badge>
          <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
            Everything a team needs to track work.
          </h2>
          <p className="mt-4 text-base leading-[1.6] text-ink-muted">
            One board for planning, tracking, and shipping — with the plumbing
            handled.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Reveal
            delay={0}
            className="md:col-span-2 lg:col-span-2 lg:row-span-2"
          >
            <div
              className={cn(
                "relative flex h-full flex-col gap-6 overflow-hidden rounded-lg border border-hairline bg-card p-7 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                CARD_ACCENTS[0].hover
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 h-1",
                  CARD_ACCENTS[0].dot
                )}
              />
              <div className="flex items-center gap-2">
                <AccentDot className={CARD_ACCENTS[0].dot} delay={0} />
                <span className="font-sans text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                  Live board
                </span>
              </div>
              <div>
                <h3 className="font-heading text-[22px] font-bold leading-[1.27] tracking-[-0.011em] text-ink">
                  Realtime board
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-ink-muted">
                  Move a card and everyone sees it — same moment, same screen.
                  Presence, comments, and assignments sync over WebSockets
                  without a refresh.
                </p>
              </div>
              <div className="mt-auto">
                <MiniBoard />
                <p className={cn(CAPTION, "mt-3")}>
                  Synced over WebSockets — no polling, no page reloads
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.07}>
            <div
              className={cn(
                "relative flex h-full flex-col gap-6 overflow-hidden rounded-lg border border-hairline bg-card p-7 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                CARD_ACCENTS[1].hover
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 h-1",
                  CARD_ACCENTS[1].dot
                )}
              />
              <AccentDot className={CARD_ACCENTS[1].dot} delay={0.3} />
              <h3 className="font-heading text-[22px] font-bold leading-[1.27] tracking-[-0.011em] text-ink">
                Workspaces &amp; roles
              </h3>
              <p className="text-[15px] leading-[1.6] text-ink-muted">
                Every workspace is an isolated tenant with its own members and
                permissions. No shared state, no leakage.
              </p>
              <p className={cn(CAPTION, "mt-auto")}>
                Roles: owner · admin · member
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.14}>
            <div
              className={cn(
                "relative flex h-full flex-col gap-6 overflow-hidden rounded-lg border border-hairline bg-card p-7 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                CARD_ACCENTS[2].hover
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 h-1",
                  CARD_ACCENTS[2].dot
                )}
              />
              <AccentDot className={CARD_ACCENTS[2].dot} delay={0.6} />
              <h3 className="font-heading text-[22px] font-bold leading-[1.27] tracking-[-0.011em] text-ink">
                Issue tracking &amp; search
              </h3>
              <p className="text-[15px] leading-[1.6] text-ink-muted">
                Every bug, task, and feature lives in one searchable backlog —
                found in a keystroke, not a meeting.
              </p>
              <p className={cn(CAPTION, "mt-auto")}>
                Full-text search across every issue
              </p>
            </div>
          </Reveal>

          <Reveal
            delay={0.21}
            className="md:col-span-2 lg:col-span-2"
          >
            <div
              className={cn(
                "relative flex h-full flex-col gap-6 overflow-hidden rounded-lg border border-hairline bg-card p-7 transition-[border-color,box-shadow] duration-300 hover:shadow-soft md:flex-row md:items-center md:justify-between",
                CARD_ACCENTS[3].hover
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 h-1",
                  CARD_ACCENTS[3].dot
                )}
              />
              <AccentDot className={CARD_ACCENTS[3].dot} delay={0.9} />
              <div className="max-w-[46ch]">
                <h3 className="font-heading text-[22px] font-bold leading-[1.27] tracking-[-0.011em] text-ink">
                  Auth &amp; access control
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-ink-muted">
                  Session-based auth with rotating refresh tokens, scoped to
                  each workspace. Who can see what stays explicit.
                </p>
              </div>
              <p className={cn(CAPTION, "shrink-0 rounded-md border border-hairline bg-canvas-soft px-3 py-2")}>
                JWT access + rotating refresh
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
