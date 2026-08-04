"use client";

import { Badge } from "@nimbus/ui/components/ui/badge";
import { container } from "./container";
import { ProductWindow } from "./product-window";
import { Reveal } from "./reveal";

const DOCS_URL =
  "https://github.com/NehanAhmed/Nimbus/tree/main/docs";

export function Spotlight() {
  return (
    <section className="py-20 lg:py-28">
      <div
        className={`${container} grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-20`}
      >
        <Reveal className="order-2 lg:order-1">
          <ProductWindow variant="live" />
        </Reveal>

        <Reveal delay={0.1} className="order-1 lg:order-2">
          <Badge>Realtime</Badge>
          <h2 className="mt-4 font-heading text-[clamp(1.875rem,3.5vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.025em] text-ink">
            Every change lands on every screen.
          </h2>
          <p className="mt-4 max-w-[44ch] text-base leading-[1.6] text-ink-muted">
            Drag a card, assign an issue, drop a comment — teammates see it the
            moment it happens. No refresh, no polling, no &ldquo;did you get
            that?&rdquo;
          </p>
          <a
            href={DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 font-sans text-[15px] font-medium text-primary no-underline transition-opacity duration-150 hover:opacity-80"
          >
            Read the API docs
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden
            >
              <path
                d="M3 11 L11 3 M5.5 3 H11 V8.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </Reveal>
      </div>
    </section>
  );
}
