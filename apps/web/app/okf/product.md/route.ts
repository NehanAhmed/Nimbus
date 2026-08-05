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
title: Nimbus — Product Overview
description: What Nimbus is, who it is for, and how it works.
resource: ${base}/
tags: [product, kanban, issue-tracker]
timestamp: 2026-08-05
---

# Nimbus — Product Overview

Nimbus is a realtime kanban issue tracker for teams. It is free to use, open source under the MIT license, and hosted — sign up, sign in, and the board is live in minutes with nothing to install.

Nimbus is built for teams that want a quiet, realtime issue tracker without per-seat pricing or a setup project. Boards, cards, comments, and assignments sync to every screen over WebSockets the moment they change, with no refresh and no polling.

How it works in four steps: create a workspace, invite the team, triage and assign work, and ship. See [Features](features.md) for capabilities, [Pricing](pricing.md) for cost, and [Comparisons](comparisons.md) for how Nimbus stacks up against Jira, Linear, and Trello.

Related: [index](index.md).
`;
  return new Response(content, { headers: HEADERS });
}
