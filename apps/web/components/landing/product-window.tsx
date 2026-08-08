"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@nimbus/ui/lib/utils";
import { KanbanBoard } from "./kanban-board";
import { EASE } from "./motion";
import { PresenceChip } from "./presence-chip";

export function ProductWindow({
  variant = "static",
  className,
}: {
  variant?: "static" | "live";
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-hairline bg-card shadow-soft",
        className
      )}
    >
      <KanbanBoard variant={variant} />
      {variant === "static" && (
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          animate={reduce ? undefined : { opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.5, ease: EASE }}
          className="absolute -bottom-4 right-4 sm:-right-4"
        >
          <PresenceChip />
        </motion.div>
      )}
    </div>
  );
}
