"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@nimbus/ui/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@nimbus/ui/components/ui/collapsible";
import type { FaqItem as FaqItemData } from "./faq-data";

const EASE = [0.16, 1, 0.3, 1] as const;

export function FaqItem({
  item,
  index,
  defaultOpen = false,
}: {
  item: FaqItemData;
  index: number;
  defaultOpen?: boolean;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="group rounded-lg border border-hairline bg-card shadow-soft transition-shadow duration-300 hover:shadow-elevated"
    >
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center justify-between gap-4 rounded-lg px-6 py-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center gap-1 rounded-full",
                item.chipBg
              )}
            >
              <span className={cn("size-1.5 rounded-full", item.accent)} />
              <span className="font-sans text-[11px] font-bold text-ink-secondary">
                {String(index + 1).padStart(2, "0")}
              </span>
            </span>
            <span className="font-heading text-[17px] font-bold leading-snug tracking-[-0.01em] text-ink">
              {item.q}
            </span>
          </span>
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
              open ? item.chipBg : "bg-ink-faint/15 group-hover:bg-ink-faint/25"
            )}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden
              className={cn(
                "shrink-0 text-ink-muted transition-transform duration-300",
                open && "rotate-180"
              )}
            >
              <path
                d="M2.5 4.5 L6 8 L9.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>
      </CollapsibleTrigger>

      {reduce ? (
        <CollapsibleContent>
          <div className="px-6 pb-6">
            <p className="pl-[44px] text-[15px] leading-[1.7] text-ink-muted">
              {item.a}
            </p>
          </div>
        </CollapsibleContent>
      ) : (
        <CollapsibleContent asChild forceMount>
          <motion.div
            className="overflow-hidden"
            initial={false}
            animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <div className="px-6 pb-6">
              <p className="pl-[44px] text-[15px] leading-[1.7] text-ink-muted">
                {item.a}
              </p>
            </div>
          </motion.div>
        </CollapsibleContent>
      )}
    </Collapsible>
  );
}
