"use client";

import { useState } from "react";
import { Logo } from "./logo";

const NAV_LINKS = ["Features", "Docs", "Pricing", "Changelog"];

export function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-bg/[0.92] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between px-6">
        <Logo />

        <div className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((label) => (
            <a
              key={label}
              href="#"
              className="font-sans text-sm font-medium text-ink-mid no-underline opacity-80 transition-opacity hover:opacity-100"
            >
              {label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <a
            href="#"
            className="hidden px-4 py-[7px] font-sans text-sm font-medium text-ink-mid no-underline sm:block"
          >
            Sign in
          </a>
          <a
            href="#"
            className="rounded-lg bg-accent px-[18px] py-[7px] font-sans text-sm font-semibold text-ink no-underline transition-colors hover:bg-accent-dark"
          >
            Get started
          </a>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            className="-mr-2 p-2 text-ink-mid md:hidden"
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
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-bg px-6 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            {NAV_LINKS.map((label) => (
              <a
                key={label}
                href="#"
                className="font-sans text-sm font-medium text-ink-mid no-underline opacity-80"
              >
                {label}
              </a>
            ))}
            <a
              href="#"
              className="font-sans text-sm font-medium text-ink-mid no-underline"
            >
              Sign in
            </a>
          </div>
        </div>
      )}
    </nav>
  );
}
