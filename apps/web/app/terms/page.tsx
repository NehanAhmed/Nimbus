import type { Metadata } from "next";
import { NavBar } from "../../components/landing/nav-bar";
import { Footer } from "../../components/landing/footer";
import { PageHero } from "../../components/pages/page-hero";
import { LegalDoc, LegalSection } from "../../components/pages/legal-doc";

export const metadata: Metadata = {
  title: "Terms of Service — Nimbus",
  description:
    "The terms for using Nimbus: the service, accounts, acceptable use, disclaimers, and your responsibilities. Simple terms, honestly written.",
  alternates: {
    canonical: "/terms",
  },
};

const CONTACT = "mailto:nehanahmed2k23@gmail.com";

const SECTIONS = [
  {
    title: "Acceptance of terms",
    body: (
      <>
        <p>
          By using Nimbus — the software or any hosted instance — you agree to
          these terms. If you are using it on behalf of a team, the team
          agrees too.
        </p>
      </>
    ),
  },
  {
    title: "The service",
    body: (
      <>
        <p>
          Nimbus is a realtime kanban issue tracker: workspaces, boards,
          issues, labels, and activity, synced over WebSockets. It is a hosted
          web app — you sign in from any browser, and we run the service for
          you.
        </p>
      </>
    ),
  },
  {
    title: "Accounts and security",
    body: (
      <>
        <p>
          You are responsible for keeping your credentials private and for
          activity under your account. If you believe an account has been
          compromised, let us know and rotate the session.
        </p>
      </>
    ),
  },
  {
    title: "Acceptable use",
    body: (
      <>
        <p>
          Use Nimbus lawfully. Do not use it to break laws, harm other people,
          or access data you are not entitled to. Workspace admins are
          responsible for the invites they send and the access they grant.
        </p>
      </>
    ),
  },
  {
    title: "Open source license",
    body: (
      <>
        <p>
          The Nimbus source code is released under the MIT license. You may
          use, modify, and distribute it freely, subject to the terms of that
          license.
        </p>
      </>
    ),
  },
  {
    title: "Intellectual property",
    body: (
      <>
        <p>
          The license grants you rights to the code. The Nimbus name and brand
          remain with the maintainers, and your workspace content remains
          yours.
        </p>
      </>
    ),
  },
  {
    title: "Disclaimers",
    body: (
      <>
        <p>
          Nimbus is provided “as is”, without warranty of any kind — express
          or implied, including fitness for a particular purpose. You run it
          at your own discretion.
        </p>
      </>
    ),
  },
  {
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the maximum extent permitted by law, the maintainers are not
          liable for indirect, incidental, or consequential damages arising
          from use of the software.
        </p>
      </>
    ),
  },
  {
    title: "Termination",
    body: (
      <>
        <p>
          You can stop using Nimbus at any time. Export your data and delete
          your account — nothing locks you in.
        </p>
      </>
    ),
  },
  {
    title: "Changes to these terms",
    body: (
      <>
        <p>
          We may update these terms as the project evolves. Material changes
          will be called out in the changelog. Continued use after a change
          means you accept it.
        </p>
      </>
    ),
  },
  {
    title: "Contact",
    body: (
      <>
        <p>
          Questions about these terms? Email{" "}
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

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main>
        <PageHero
          badge="Terms"
          title="Simple terms, honestly written."
          description="What you can expect from Nimbus, and what we expect from you."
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
