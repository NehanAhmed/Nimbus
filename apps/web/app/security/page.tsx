import type { Metadata } from "next";
import { cn } from "@nimbus/ui/lib/utils";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { container } from "../../components/landing/container";
import { PageHero } from "../../components/pages/page-hero";
import { LegalDoc, LegalSection } from "../../components/pages/legal-doc";
import { Reveal } from "../../components/landing/reveal";
import { AccentDot } from "../../components/landing/accent-dot";

export const metadata: Metadata = {
  title: "Security — Nimbus Realtime Issue Tracker",
  description:
    "How Nimbus keeps work safe: JWT sessions, workspace-scoped roles, rate limiting, and encrypted storage. Plus how to report a vulnerability.",
  alternates: {
    canonical: "/security",
  },
};

const CONTACT = "mailto:nehanahmed2k23@gmail.com";

const GLANCE = [
  {
    title: "Encrypted in transit",
    body: "All traffic rides TLS, and storage is encrypted by the provider.",
  },
  {
    title: "Isolated by workspace",
    body: "Members, roles, and data are scoped per workspace — no leakage.",
  },
  {
    title: "Audited changes",
    body: "Every move, edit, and invite lands in the activity log.",
  },
];

const ACCENTS = [
  { dot: "bg-accent-sky", hover: "hover:border-accent-sky/50" },
  { dot: "bg-accent-purple", hover: "hover:border-accent-purple/50" },
  { dot: "bg-accent-pink", hover: "hover:border-accent-pink/50" },
  { dot: "bg-accent-orange", hover: "hover:border-accent-orange/50" },
  { dot: "bg-accent-teal", hover: "hover:border-accent-teal/50" },
  { dot: "bg-accent-green", hover: "hover:border-accent-green/50" },
] as const;

const SECTIONS = [
  {
    title: "Authentication",
    body: (
      <>
        <p>
          Sessions use short-lived JWT access tokens with rotating refresh
          tokens, both in httpOnly cookies. Expired access is refreshed
          silently; refresh rotation happens on a dedicated endpoint to avoid
          write races.
        </p>
      </>
    ),
  },
  {
    title: "Authorization",
    body: (
      <>
        <p>
          Every workspace is a tenant. Access is enforced with a strict role
          hierarchy — owner, admin, member — and cross-role changes require
          the actor to outrank the target. Guests can never reach another
          workspace&apos;s data.
        </p>
      </>
    ),
  },
  {
    title: "Rate limiting",
    body: (
      <>
        <p>
          Authentication and workspace routes are rate-limited per endpoint
          group — reads and writes separately. Limits live in Redis when
          available and fall back to an in-memory store, so the API stays
          responsive under abuse.
        </p>
      </>
    ),
  },
  {
    title: "Data protection",
    body: (
      <>
        <p>
          Traffic is encrypted in transit with TLS, and data is encrypted at
          rest on provider-managed storage. Secrets are read from environment
          variables, never committed or logged.
        </p>
      </>
    ),
  },
  {
    title: "Responsible disclosure",
    body: (
      <>
        <p>
          Found a vulnerability? Email{" "}
          <a
            href={CONTACT}
            className="font-medium text-primary no-underline hover:opacity-80"
          >
            nehanahmed2k23@gmail.com
          </a>{" "}
          with the details and we will respond promptly. Please do not exploit
          issues beyond what is needed to demonstrate them.
        </p>
      </>
    ),
  },
];

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Security"
          title="Security that ships with the product."
          description="Sessions, roles, limits, and logs — built in, not bolted on."
        />

        <section className="pb-20 lg:pb-24">
          <div className={container}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {GLANCE.map((item, index) => (
                <Reveal key={item.title} delay={index * 0.07}>
                  <div
                    className={cn(
                      "flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-7 transition-[border-color,box-shadow] duration-300 hover:shadow-soft",
                      ACCENTS[index % ACCENTS.length]!.hover
                    )}
                  >
                    <AccentDot
                      className={ACCENTS[index % ACCENTS.length]!.dot}
                      delay={index * 0.3}
                    />
                    <h2 className="font-heading text-[20px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">
                      {item.title}
                    </h2>
                    <p className="text-[15px] leading-[1.6] text-ink-muted">
                      {item.body}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <LegalDoc updated="August 5, 2026">
          {SECTIONS.map((section) => (
            <LegalSection key={section.title} title={section.title}>
              {section.body}
            </LegalSection>
          ))}
        </LegalDoc>
      </main>
      <Footer />
    </div>
  );
}
