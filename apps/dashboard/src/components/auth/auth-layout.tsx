import type { ReactNode } from "react";
import { Link } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import { CloudIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Shared chrome for the auth pages: centered white card on the warm canvas
 * with a subtle fade-and-rise entrance. Follows DESIGN.md's feature-card
 * treatment (hairline + soft shadow, Montserrat heading).
 */
export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-canvas-soft px-4 py-10">
      <motion.div
        className="w-full max-w-md"
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <Link
          to="/"
          className="mb-6 flex items-center justify-center gap-2.5"
          aria-label="Nimbus home"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CloudIcon className="size-5" aria-hidden="true" />
          </span>
          <span className="font-heading text-xl font-semibold tracking-tight">Nimbus</span>
        </Link>

        <Card className="border-hairline shadow-soft">
          <CardHeader>
            <CardTitle className="text-heading-2">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>

        {footer && (
          <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>
        )}
      </motion.div>
    </div>
  );
}
