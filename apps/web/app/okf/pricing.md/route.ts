import { siteConfig } from "../../../lib/site";

export const dynamic = "force-static";

const HEADERS = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

export function GET() {
  const base = siteConfig.url;
  const content = `---
type: Article
title: Nimbus — Pricing
description: Nimbus is $0 forever with unlimited boards, issues, and team members. No per-seat pricing.
resource: ${base}/pricing
tags: [pricing, free, open-source]
timestamp: 2026-08-05
---

# Nimbus — Pricing

Nimbus is free to use. There is no paid tier and no per-seat pricing.

## Free
- Price: $0/month, no credit card required
- Account: sign up with your email and sign in from any browser
- Limits: unlimited boards, unlimited issues, unlimited team members
- Hosting: hosted by Nimbus — nothing to install, nothing to run
- Features: realtime kanban boards, workspaces with roles (owner, admin, member), full-text issue search, labels and filtering, presence indicators, activity log, JWT auth with rotating refresh tokens
- Support: email ${siteConfig.email}, plus the community on GitHub

## Enterprise / paid
- Not available yet. Nimbus is free for every team today; paid plans may be offered in the future. If introduced, the free plan stays free.

See [Product](product.md) and [Features](features.md). Related: [index](index.md).
`;
  return new Response(content, { headers: HEADERS });
}
