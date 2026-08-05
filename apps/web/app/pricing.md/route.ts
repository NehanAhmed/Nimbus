import { siteConfig } from "../../lib/site";

export const dynamic = "force-static";

export function GET() {
  const content = `# Pricing — Nimbus

Nimbus is free to use. There is no paid tier and no per-seat pricing.

## Free
- Price: $0/month, no credit card required
- Account: Sign up with your email and sign in from any browser
- Limits: Unlimited boards, unlimited issues, unlimited team members
- Hosting: Hosted by Nimbus — nothing to install, nothing to run
- Features: Realtime kanban boards, workspaces with roles (owner, admin, member), full-text issue search, labels and filtering, presence indicators, activity log, JWT auth with rotating refresh tokens
- Support: Email ${siteConfig.email}, plus the community on [GitHub](https://github.com/NehanAhmed/Nimbus)

## Enterprise / paid
- Not available yet. Nimbus is free for every team today; paid plans may be offered in the future.

Contact: ${siteConfig.email}
`;
  return new Response(content, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
