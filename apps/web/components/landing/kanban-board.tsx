"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@nimbus/ui/lib/utils";
import { KANBAN } from "./data";
import { IssueCard } from "./issue-card";

function WindowChrome() {
  return (
    <div className="flex items-center gap-3 border-b border-hairline bg-card px-4 py-[10px]">
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="block size-2.5 rounded-full bg-ink-faint/40"
          />
        ))}
      </div>
      <span className="font-montserrat text-xs text-ink-muted">
        Nimbus · Atlas workspace · Sprint 12
      </span>
    </div>
  );
}

export function KanbanBoard({
  variant = "static",
  className,
}: {
  variant?: "static" | "live";
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <div className={cn("bg-card", className)}>
      <WindowChrome />
      <div className="grid grid-cols-4 divide-x divide-hairline overflow-x-auto">
        {KANBAN.map((column) => {
          const isMovingCard = variant === "live" && column.id === "in-progress";

          return (
            <div
              key={column.id}
              className="min-w-[150px] px-2.5 py-3"
              aria-label={`${column.label} column`}
            >
              <div className="mb-2.5 flex items-center gap-1.5">
                <span className={cn("block size-2 rounded-full", column.dot)} />
                <span className="font-montserrat text-xs font-semibold text-ink">
                  {column.label}
                </span>
                <span className="ml-auto font-sans text-[11px] text-ink-faint">
                  {column.issues.length}
                </span>
                {isMovingCard && (
                  <motion.span
                    aria-hidden
                    className="ml-1 block size-2 rounded-full bg-accent-green"
                    initial={reduce ? undefined : { opacity: 0.3 }}
                    animate={
                      reduce ? undefined : { opacity: [0.3, 1, 0.3] }
                    }
                    transition={
                      reduce
                        ? undefined
                        : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
                    }
                  />
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                {column.issues.map((issue, index) => {
                  if (isMovingCard && index === column.issues.length - 1) {
                    return (
                      <motion.div
                        key={issue.id}
                        initial={reduce ? undefined : { x: 0, y: 0 }}
                        animate={
                          reduce
                            ? undefined
                            : {
                                transform: [
                                  "translate(0px, 0px)",
                                  "translate(88px, -6px)",
                                  "translate(0px, 0px)",
                                ],
                              }
                        }
                        transition={
                          reduce
                            ? undefined
                            : { duration: 5, repeat: Infinity, ease: "easeInOut" }
                        }
                      >
                        <IssueCard issue={issue} className="shadow-soft" />
                      </motion.div>
                    );
                  }
                  return <IssueCard key={issue.id} issue={issue} />;
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
