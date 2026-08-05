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
title: Nimbus — Features
description: Realtime kanban boards, isolated workspaces with roles, full-text search, labels, presence, and an activity log.
resource: ${base}/features
tags: [features, kanban, search, rbac]
timestamp: 2026-08-05
---

# Nimbus — Features

- **Realtime boards**: move a card and every screen updates the moment it changes, over WebSockets. No refresh, no polling.
- **Workspaces and roles**: every workspace is an isolated tenant with its own members and permissions. Roles are owner, admin, and member.
- **Issue tracking and search**: full-text search across every issue, with color-coded labels and filtering.
- **Presence indicators**: see who is online and where they are working, plus notifications and mentions.
- **Activity log**: every move, edit, and invite is recorded with who changed it.
- **Auth and access control**: JWT access tokens with rotating refresh tokens in httpOnly cookies, scoped per workspace.

Nimbus is kanban-first and deliberately simple: no scrum sprints, no burndown reports, and no integration marketplace yet. See [Product](product.md) for the overview and [Pricing](pricing.md) for what it costs. Related: [index](index.md).
`;
  return new Response(content, { headers: HEADERS });
}
