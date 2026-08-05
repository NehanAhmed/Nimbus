import { siteConfig } from "../../lib/site";

export const dynamic = "force-static";

export function GET() {
  const base = siteConfig.url;
  const content = `# Nimbus

> Realtime kanban issue tracker for teams that move fast.

Last updated: 2026-08-05

Nimbus is a free, hosted realtime kanban issue tracker. Sign up, sign in, and your board is live in minutes — no installs, no servers to run. Boards, cards, comments, and assignments sync to every screen over WebSockets the moment they change, with no refresh and no polling.

Key capabilities: realtime kanban boards, isolated workspaces with roles (owner, admin, member), full-text issue search, color-coded labels and filtering, presence indicators and notifications, an activity log, and JWT-based auth with rotating refresh tokens. Everything runs in the browser on Nimbus's hosted service, free to use with no per-seat pricing. Nimbus is open source under the MIT license.

## Key pages

- [Home](${base}/)
- [Features](${base}/features)
- [How it works](${base}/how-it-works)
- [Get started](${base}/get-started)
- [Pricing](${base}/pricing)
- [Pricing (markdown)](${base}/pricing.md)
- [About](${base}/about)
- [Contact](${base}/contact)
- [Nimbus vs Jira](${base}/compare/nimbus-vs-jira)
- [Nimbus vs Linear](${base}/compare/nimbus-vs-linear)
- [Nimbus vs Trello](${base}/compare/nimbus-vs-trello)
- [All comparisons](${base}/compare)
- [Glossary of kanban and agile terms](${base}/glossary)
- [Security](${base}/security)
- [Source code on GitHub](https://github.com/NehanAhmed/Nimbus)

## Optional

- [Open Knowledge Format bundle](${base}/okf/index.md): the site's key content as cross-linked markdown files for agent-readable access.

## Purpose

Nimbus is built for teams that want a quiet, realtime issue tracker without per-seat pricing or a setup project. Sign up, invite the team, and start moving cards.
`;
  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
