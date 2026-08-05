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
title: Nimbus — Security
description: How Nimbus keeps work safe: JWT sessions, workspace-scoped roles, rate limiting, and encrypted storage.
resource: ${base}/security
tags: [security, auth, rbac]
timestamp: 2026-08-05
---

# Nimbus — Security

- **Encrypted in transit**: all traffic rides TLS, and storage is encrypted by the provider.
- **Authentication**: short-lived JWT access tokens with rotating refresh tokens, both in httpOnly cookies.
- **Authorization**: every workspace is a tenant, enforced with a strict role hierarchy (owner, admin, member). Cross-role changes require the actor to outrank the target.
- **Rate limiting**: auth and workspace routes are rate-limited per endpoint group, reads and writes separately, with a Redis store when available.
- **Audited changes**: every move, edit, and invite lands in the activity log.
- **Responsible disclosure**: report vulnerabilities to ${siteConfig.email}.

Related: [index](index.md), [Features](features.md).
`;
  return new Response(content, { headers: HEADERS });
}
