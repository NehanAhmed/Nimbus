"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@nimbus/ui/lib/utils";

export function AccentDot({
  className,
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.span
      aria-hidden
      className={cn("block size-2 rounded-full", className)}
      animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
      transition={
        reduce
          ? undefined
          : {
              duration: 2.4,
              repeat: Infinity,
              ease: "easeInOut",
              delay,
            }
      }
    />
  );
}
