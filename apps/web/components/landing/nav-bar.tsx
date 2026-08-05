"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { Button } from "@nimbus/ui/components/ui/button";
import { cn } from "@nimbus/ui/lib/utils";
import { container } from "./container";
import { Wordmark } from "./wordmark";
import { GitHubButton } from "./github-button";

const NAV_LINKS = [
  { label: "Features", href: "/features" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Get started", href: "/get-started" },
];

export function NavBar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 8);
  });

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,border-color] duration-300",
        scrolled
          ? "border-b border-hairline bg-canvas/85 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <nav className={cn(container, "flex h-16 items-center justify-between")}>
        <Link href="/" aria-label="Nimbus home" className="no-underline">
          <Wordmark />
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-sans text-[15px] text-ink-secondary no-underline transition-colors duration-150 hover:text-ink"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href="#"
            className="px-1 font-sans text-[15px] text-ink-secondary no-underline transition-colors duration-150 hover:text-ink"
          >
            Sign in
          </a>
          <GitHubButton />
          <Button variant="outline" size="sm" asChild>
            <a href="/get-started">Get started</a>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          className="-mr-2 p-2 text-ink md:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
            {open ? (
              <path
                d="M4 4 L16 16 M16 4 L4 16"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M2.5 5.5 H17.5 M2.5 10 H17.5 M2.5 14.5 H17.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="border-b border-hairline bg-canvas md:hidden"
          >
            <div className={cn(container, "flex flex-col gap-1 py-4")}>
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-2.5 font-sans text-[15px] text-ink-secondary no-underline transition-colors duration-150 hover:text-ink"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-hairline pt-4">
                <a
                  href="#"
                  className="px-2 font-sans text-[15px] text-ink-secondary no-underline"
                >
                  Sign in
                </a>
                <div className="flex items-center gap-2">
                  <GitHubButton />
                  <Button variant="outline" size="sm" asChild>
                    <a href="/get-started" onClick={() => setOpen(false)}>
                      Get started
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
