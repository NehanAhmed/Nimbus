import { siteConfig } from "../../../lib/site";

export const dynamic = "force-static";

const HEADERS = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

export function GET() {
  const base = siteConfig.url;
  const content = `---
type: Collection
title: Nimbus — Comparisons
description: Honest, dated feature and pricing comparisons against Jira, Linear, and Trello.
resource: ${base}/compare/nimbus-vs-jira
tags: [comparisons, jira, linear, trello]
timestamp: 2026-08-05
---

# Nimbus — Comparisons

Honest, dated feature and pricing comparisons, updated August 2026. If another tool is a better fit, the page says so.

## Nimbus vs Jira

Nimbus wins when you want realtime kanban at $0 with no user limits. Jira wins when you need scrum sprints, roadmaps, reports, automation, and the Atlassian ecosystem. Jira's free tier is useful up to 10 users; Nimbus has no user limit.

See [Nimbus vs Jira](${base}/compare/nimbus-vs-jira).

## Nimbus vs Linear

Nimbus wins when you want realtime kanban with no user limit and no issue cap, at $0 forever. Linear wins when you need cycles, Triage Intelligence, Insights, or its app ecosystem. Linear's free tier caps at 250 issues and 2 teams.

See [Nimbus vs Linear](${base}/compare/nimbus-vs-linear).

## Nimbus vs Trello

Nimbus wins when you want true realtime collaboration — live presence and sync — with unlimited boards at $0. Trello wins when you want its Timeline, Calendar, Dashboard views, Power-Up ecosystem, or Atlassian governance. Trello's free tier caps at 10 boards and 10 collaborators.

See [Nimbus vs Trello](${base}/compare/nimbus-vs-trello).

Related: [index](index.md), [Pricing](pricing.md).
`;
  return new Response(content, { headers: HEADERS });
}
