import type { ReactNode } from "react";
import { motion } from "framer-motion";

export function Float({
  className,
  delay = 0,
  duration = 4.5,
  distance = 8,
  reduce,
  children,
}: {
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
  reduce: boolean | null;
  children: ReactNode;
}) {
  return (
    <motion.div
      className={className}
      animate={
        reduce
          ? undefined
          : {
              transform: [
                "translateY(0px)",
                `translateY(${-distance}px)`,
                "translateY(0px)",
              ],
            }
      }
      transition={{ repeat: Infinity, duration, delay, ease: "easeInOut" }}
      whileHover={
        reduce
          ? undefined
          : {
              rotate: [0, -8, 8, -5, 5, 0],
              transition: {
                repeat: Infinity,
                repeatDelay: 0.35,
                duration: 0.45,
                ease: "easeInOut",
              },
            }
      }
    >
      {children}
    </motion.div>
  );
}
