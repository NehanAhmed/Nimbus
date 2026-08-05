import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { PageHero } from "../../components/pages/page-hero";
import { LegalDoc, LegalSection } from "../../components/pages/legal-doc";

export const metadata: Metadata = {
  title: "Privacy Policy — Nimbus",
  description:
    "How Nimbus handles your data: what we collect, where it lives, and the choices you keep. No tracking, no selling, ever.",
  alternates: {
    canonical: "/privacy",
  },
};

const CONTACT = "mailto:nehanahmed2k23@gmail.com";

const SECTIONS = [
  {
    title: "What we collect",
    body: (
      <>
        <p>
          The minimum needed to run the product: your account email and name,
          and the workspace content you create — boards, issues, comments, and
          labels. We do not collect analytics, telemetry, or behavioural data
          from the product.
        </p>
      </>
    ),
  },
  {
    title: "How we use it",
    body: (
      <>
        <p>
          Everything we store exists to provide the service: authenticate you,
          sync your boards in realtime, and keep your workspace intact. We
          never sell data, never run ads, and never mine your content.
        </p>
      </>
    ),
  },
  {
    title: "Where your data lives",
    body: (
      <>
        <p>
          Your workspace data is stored in encrypted, provider-managed
          storage. Nimbus runs the service, and your data lives in a database
          you can always export. We do not mine, sell, or share your content.
        </p>
      </>
    ),
  },
  {
    title: "Cookies and sessions",
    body: (
      <>
        <p>
          We use httpOnly session cookies for authentication only — access
          tokens and rotating refresh tokens. There are no tracking cookies,
          no fingerprinting, and no third-party ad scripts.
        </p>
      </>
    ),
  },
  {
    title: "Third-party services",
    body: (
      <>
        <p>
          The marketing site reads public repository statistics from the
          GitHub API, and the source code is hosted on GitHub. Neither sees
          your workspace data.
        </p>
      </>
    ),
  },
  {
    title: "Site analytics",
    body: (
      <>
        <p>
          The marketing site uses{" "}
          <a
            href="https://plausible.io"
            className="font-medium text-primary no-underline hover:opacity-80"
          >
            Plausible Analytics
          </a>{" "}
          to understand aggregate traffic — page views, referrers, and
          countries. Plausible is cookie-free, does not fingerprint devices,
          and collects no personal data, so no consent banner is required. The
          analytics script loads only when the site is configured with a
          Plausible domain, and it never sees your workspace data.
        </p>
      </>
    ),
  },
  {
    title: "Data retention",
    body: (
      <>
        <p>
          Your data stays until you remove it. Delete an issue, a workspace,
          or your account and the records go with it.
        </p>
      </>
    ),
  },
  {
    title: "Your rights",
    body: (
      <>
        <p>
          You can access, correct, export, or delete your data at any time.
          Reach out and we will make it happen.
        </p>
      </>
    ),
  },
  {
    title: "Contact",
    body: (
      <>
        <p>
          Questions about this policy? Email{" "}
          <a
            href={CONTACT}
            className="font-medium text-primary no-underline hover:opacity-80"
          >
            nehanahmed2k23@gmail.com
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Privacy"
          title="Your data, on your terms."
          description="We collect as little as possible, keep it secure, and never sell it."
        />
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
