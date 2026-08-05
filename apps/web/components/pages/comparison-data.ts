export type ComparisonRow = {
  criterion: string;
  nimbus: string;
  competitor: string;
};

export type ComparisonPricingTier = {
  name: string;
  price: string;
  note: string;
};

export type Comparison = {
  slug: string;
  competitor: string;
  badge: string;
  title: string;
  description: string;
  verdict: string;
  updated: string;
  updatedIso: string;
  rows: ComparisonRow[];
  nimbusPricing: ComparisonPricingTier[];
  competitorPricing: ComparisonPricingTier[];
  nimbusFor: { title: string; body: string }[];
  competitorFor: { title: string; body: string }[];
  faq: { q: string; a: string }[];
};

export const COMPARISONS: Comparison[] = [
  {
    slug: "nimbus-vs-jira",
    competitor: "Jira",
    badge: "Compare",
    title: "Nimbus vs Jira.",
    description:
      "A realtime kanban board for the browser against the heavyweight of issue tracking. An honest feature and pricing comparison, updated August 2026.",
    verdict:
      "Both tools track issues, but they fit different teams. Jira wins when you need scrum sprints, roadmaps, reports, automation, and the Atlassian ecosystem, and its free tier is genuinely useful up to 10 users. Nimbus wins when you want realtime kanban at $0 with no user limits, nothing to install, and a board that is live minutes after signup.",
    updated: "August 2026",
    updatedIso: "2026-08-05",
    rows: [
      {
        criterion: "Realtime collaboration",
        nimbus:
          "Cards, comments, and presence sync to every screen over WebSockets the moment they change. No refresh, no polling.",
        competitor:
          "Pages refresh without a reload, but there is no live presence layer and updates are not instant across boards.",
      },
      {
        criterion: "Pricing",
        nimbus:
          "$0 forever. No per-seat billing, no user limits, no feature gates.",
        competitor:
          "Free for up to 10 users, then Standard from about $7.91 per user per month and Premium about $14.54, annual billing (July 2026 list).",
      },
      {
        criterion: "Hosting",
        nimbus:
          "Hosted for you. Sign up and sign in from any browser; nothing to install, nothing to run.",
        competitor:
          "Jira Cloud is hosted too. Data Center self-managed is quote-based and new-customer sales wound down in 2026.",
      },
      {
        criterion: "Boards and views",
        nimbus:
          "A realtime kanban board built around live collaboration.",
        competitor:
          "Kanban and scrum boards, sprints, backlog, timeline, calendar, and summary views.",
      },
      {
        criterion: "Roles and permissions",
        nimbus:
          "Three clear roles, owner, admin, and member, scoped per workspace. Explicit and quick to set up.",
        competitor:
          "Project roles and permission schemes. Powerful, but more to learn and administer.",
      },
      {
        criterion: "Search",
        nimbus:
          "Full-text search across every issue, one keystroke away.",
        competitor:
          "JQL, a powerful query language with a real learning curve.",
      },
      {
        criterion: "Agile reports",
        nimbus:
          "Not available yet. The activity log covers what changed and who changed it.",
        competitor:
          "Velocity, burndown, dashboards, and advanced roadmaps on Premium.",
      },
      {
        criterion: "Automation and apps",
        nimbus:
          "Not available yet. Deliberately simple.",
        competitor:
          "Automation rules plus a marketplace of thousands of apps, billed separately.",
      },
      {
        criterion: "Time tracking",
        nimbus: "Not available yet.",
        competitor:
          "Via paid marketplace apps such as Tempo Timesheets.",
      },
      {
        criterion: "Audit trail",
        nimbus:
          "Every move, edit, and invite lands in the activity log on every plan.",
        competitor:
          "Audit logs arrive on paid plans; the free tier does not include them.",
      },
      {
        criterion: "Mobile",
        nimbus:
          "Responsive web app; no native apps yet.",
        competitor:
          "Native iOS and Android apps included with every plan.",
      },
      {
        criterion: "Support",
        nimbus:
          "Email support plus an open source community on GitHub.",
        competitor:
          "Atlassian community on Free, 9/5 support on Standard, 24/7 with SLAs on Premium.",
      },
      {
        criterion: "Data ownership",
        nimbus:
          "Your data stays in Nimbus's hosted database, never sold or shared, and you can delete it any time.",
        competitor:
          "Your data lives in Atlassian's cloud unless you run the quote-based Data Center tier.",
      },
      {
        criterion: "Setup time",
        nimbus:
          "Minutes: sign up, create a workspace, invite the team.",
        competitor:
          "The site starts fast, but workflow and permission configuration takes real time to get right.",
      },
    ],
    nimbusPricing: [
      {
        name: "Nimbus",
        price: "$0 forever",
        note: "Free to use with unlimited boards, issues, and team members. Sign up and sign in from any browser; nothing to install and no servers to run.",
      },
    ],
    competitorPricing: [
      {
        name: "Jira Free",
        price: "$0",
        note: "Up to 10 users, 2 GB storage, scrum and kanban boards, 100 automation runs per month.",
      },
      {
        name: "Jira Standard",
        price: "~$7.91 / user / month",
        note: "Annual billing (July 2026 list). Adds permissions, audit logs, and more automation.",
      },
      {
        name: "Jira Premium",
        price: "~$14.54 / user / month",
        note: "Annual billing. Adds advanced roadmaps, unlimited storage, and SLA-backed support.",
      },
    ],
    nimbusFor: [
      {
        title: "You want realtime kanban at $0",
        body: "No per-seat billing, no user limits, no feature gates. Free to use, so the price never surprises you.",
      },
      {
        title: "You want zero setup",
        body: "Sign up, sign in, and the board is live in minutes. Nothing to install and no server to run, while Jira takes real time to configure workflows and permissions.",
      },
      {
        title: "Your team lives in kanban, not process",
        body: "A quiet board with roles, search, labels, presence, and an activity log. No workflow engine to configure, no permission schemes to learn.",
      },
    ],
    competitorFor: [
      {
        title: "You run scrum with sprints and reports",
        body: "Sprints, velocity, burndown, dashboards, and roadmaps are native. Nimbus is kanban-only for now.",
      },
      {
        title: "You depend on the Atlassian ecosystem",
        body: "Confluence, Bitbucket, deep JQL search, automation rules, and a marketplace of thousands of apps.",
      },
      {
        title: "You need enterprise compliance and support",
        body: "Audit logs, SSO and SCIM on paid tiers, SLA-backed support, and custom enterprise contracts.",
      },
    ],
    faq: [
      {
        q: "Is Nimbus cheaper than Jira?",
        a: "Yes. Nimbus is free to use, with unlimited users and boards and no per-seat billing. Jira is free for up to 10 users, then Standard costs about $7.91 per user per month and Premium about $14.54 per user per month on annual billing, at July 2026 list prices.",
      },
      {
        q: "Can Nimbus replace Jira?",
        a: "It depends on your workflow. Teams that track work on a kanban board can replace Jira with Nimbus in minutes, with nothing to install and no setup project. Teams that need scrum sprints, burndown reports, roadmaps, automation rules, or Atlassian apps should stay on Jira. Nimbus is kanban-first and deliberately simple.",
      },
      {
        q: "Does Nimbus support scrum sprints?",
        a: "Not yet. Nimbus ships a realtime kanban board with workspaces, roles, search, labels, presence, and an activity log. Sprints, velocity, and burndown reports are not available today, so scrum teams should evaluate Jira or another scrum tool.",
      },
      {
        q: "Do I need to install anything to use Nimbus?",
        a: "No. Nimbus is a hosted web app. Sign up, sign in, and start tracking from any browser. There is no download, no server to run, and no infrastructure to maintain. Nimbus handles hosting, storage, and access control for you. Jira's self-managed option is quote-based, and new-customer sales wound down in 2026.",
      },
      {
        q: "Which is better for a small team?",
        a: "For a team that wants a realtime kanban board with no cost ceiling, Nimbus. There is no per-seat pricing and no user limit, so growing past 10 users costs nothing. Jira's free tier is also strong for small teams, but it caps at 10 users and adds per-seat cost after that.",
      },
    ],
  },
  {
    slug: "nimbus-vs-linear",
    competitor: "Linear",
    badge: "Compare",
    title: "Nimbus vs Linear.",
    description:
      "A realtime kanban board at $0 against the fast, opinionated issue tracker with per-seat pricing. An honest feature and pricing comparison, updated August 2026.",
    verdict:
      "Linear is fast, keyboard-first, and opinionated, and teams happily pay per seat for it. Its free tier is usable, but caps at 250 issues and 2 teams. Nimbus wins when you want realtime kanban with no user limit and no issue cap, at $0 forever, with nothing to install. Linear wins when you need cycles, triage intelligence, Insights, or its app ecosystem enough to pay $10-16 per user per month.",
    updated: "August 2026",
    updatedIso: "2026-08-05",
    rows: [
      {
        criterion: "Realtime collaboration",
        nimbus:
          "Cards, comments, and presence sync to every screen over WebSockets the moment they change. No refresh, no polling.",
        competitor:
          "Very fast, but updates are not broadcast: there is no live presence layer, and collaborators do not see changes in real time.",
      },
      {
        criterion: "Pricing",
        nimbus:
          "$0 forever. No per-seat billing, no user limits, no issue caps, no feature gates.",
        competitor:
          "Free caps at 250 issues and 2 teams, then Basic from $10 per user per month and Business from $16, billed yearly (July 2026 list).",
      },
      {
        criterion: "Issue limits",
        nimbus: "Unlimited issues on every plan, because there is only one plan.",
        competitor:
          "The free plan allows 250 issues in total, which most active teams hit within a few months. Paid plans are unlimited.",
      },
      {
        criterion: "Boards and views",
        nimbus: "A realtime kanban board built around live collaboration.",
        competitor:
          "Kanban-style boards plus cycles (sprints), project views, and roadmaps.",
      },
      {
        criterion: "AI features",
        nimbus:
          "Not available yet. Deliberately simple.",
        competitor:
          "Triage Intelligence, Code Intelligence, and AI coding sessions (beta) with separately purchased credits.",
      },
      {
        criterion: "Roles and permissions",
        nimbus:
          "Three clear roles, owner, admin, and member, scoped per workspace. Explicit and quick to set up.",
        competitor:
          "Admin roles on Basic; private teams and guest accounts are gated to Business.",
      },
      {
        criterion: "Search",
        nimbus:
          "Full-text search across every issue, one keystroke away.",
        competitor:
          "Fast full-text search with saved filters and command palette navigation.",
      },
      {
        criterion: "Automation and integrations",
        nimbus:
          "Not available yet. Deliberately simple.",
        competitor:
          "Deep integrations (GitHub, Slack, Figma, Zendesk, Intercom) and automation rules, with more on Business.",
      },
      {
        criterion: "Audit trail",
        nimbus:
          "Every move, edit, and invite lands in the activity log on every plan.",
        competitor:
          "Audit logs arrive on the custom-quoted Enterprise tier.",
      },
      {
        criterion: "Mobile",
        nimbus: "Responsive web app; no native apps yet.",
        competitor: "Native iOS and Android apps included with every plan.",
      },
      {
        criterion: "Support",
        nimbus:
          "Email support plus an open source community on GitHub.",
        competitor: "Email support on all plans, with priority support on Business.",
      },
      {
        criterion: "Open source",
        nimbus:
          "Open source under the MIT license, with the full source on GitHub.",
        competitor:
          "Closed source. No self-hosted option and no open source program.",
      },
      {
        criterion: "Setup time",
        nimbus:
          "Minutes: sign up, create a workspace, invite the team.",
        competitor:
          "Also fast, but the 250-issue free cap means budgeting for Basic within the first months.",
      },
    ],
    nimbusPricing: [
      {
        name: "Nimbus",
        price: "$0 forever",
        note: "Free to use with unlimited boards, issues, and team members. Sign up and sign in from any browser; nothing to install and no servers to run.",
      },
    ],
    competitorPricing: [
      {
        name: "Linear Free",
        price: "$0",
        note: "Up to 10 users, 2 teams, and 250 issues in total — the issue cap is the real limit.",
      },
      {
        name: "Linear Basic",
        price: "$10 / user / month",
        note: "Billed yearly ($12 monthly). 5 teams, unlimited issues, unlimited file uploads, admin roles.",
      },
      {
        name: "Linear Business",
        price: "$16 / user / month",
        note: "Billed yearly ($18 monthly). Unlimited teams, private teams, guest accounts, Triage Intelligence, Insights.",
      },
      {
        name: "Linear Enterprise",
        price: "Custom",
        note: "SAML/SCIM SSO, audit logs, and advanced org modeling, quoted annually.",
      },
    ],
    nimbusFor: [
      {
        title: "You want realtime kanban at $0",
        body: "No per-seat billing, no user limits, and no 250-issue ceiling. Free to use, so the price never surprises you.",
      },
      {
        title: "You want presence, not just speed",
        body: "Cards, comments, and assignments sync over WebSockets with a live presence layer — everyone sees the board move at the same moment.",
      },
      {
        title: "You want open source software",
        body: "Nimbus is MIT-licensed and built in the open on GitHub. Read the source, run it, or contribute to it.",
      },
    ],
    competitorFor: [
      {
        title: "You run cycles and want planning views",
        body: "Cycles, project views, and roadmaps are native. Nimbus is kanban-only for now.",
      },
      {
        title: "You want AI-assisted triage",
        body: "Triage Intelligence, Code Intelligence, and AI coding sessions are Linear's differentiators — and paid.",
      },
      {
        title: "You live in the keyboard",
        body: "Linear's command palette, saved filters, and fast integrations are the best in the category for power users.",
      },
    ],
    faq: [
      {
        q: "Is Nimbus cheaper than Linear?",
        a: "Yes. Nimbus is free to use, with unlimited boards, issues, and team members. Linear's free plan caps at 250 issues and 2 teams, then Basic costs $10 per user per month and Business $16 per user per month billed yearly, at July 2026 list prices.",
      },
      {
        q: "Can Nimbus replace Linear?",
        a: "For teams that track work on a kanban board, yes — with no per-seat cost and nothing to install. Teams that rely on Linear's cycles, Triage Intelligence, Insights, private teams, or its integration ecosystem may want to stay, since Nimbus is kanban-first and deliberately simple.",
      },
      {
        q: "Does Linear have a free plan?",
        a: "Yes, and it is genuinely usable — unlimited members, 2 teams, and 250 issues in total. Most active teams hit the 250-issue cap within a few months and move to Basic at $10 per user per month, billed yearly.",
      },
      {
        q: "Is Nimbus open source?",
        a: "Yes. Nimbus is open source under the MIT license, with the full source available on GitHub. Linear is closed source with no self-hosted option.",
      },
      {
        q: "Which is better for a small team?",
        a: "For a team that wants realtime kanban with no cost ceiling, Nimbus — there is no per-seat pricing and no issue cap. Linear's free tier works until you cross 250 issues or need a third team, then it is $10 or $16 per user per month.",
      },
    ],
  },
  {
    slug: "nimbus-vs-trello",
    competitor: "Trello",
    badge: "Compare",
    title: "Nimbus vs Trello.",
    description:
      "A realtime kanban board for the browser against the classic board tool, now under Atlassian with per-seat pricing. An honest feature and pricing comparison, updated August 2026.",
    verdict:
      "Trello popularized the digital kanban board and its free tier is one of the friendliest in the category, but it caps at 10 boards and 10 collaborators, and the views teams actually want (Timeline, Calendar, Dashboard) sit on Premium at $10 per user per month. Nimbus wins when you want true realtime collaboration — live presence and sync — with unlimited boards at $0. Trello wins when you want its extra views, Power-Up ecosystem, or Atlassian governance.",
    updated: "August 2026",
    updatedIso: "2026-08-05",
    rows: [
      {
        criterion: "Realtime collaboration",
        nimbus:
          "Cards, comments, and presence sync to every screen over WebSockets the moment they change. No refresh, no polling.",
        competitor:
          "No live presence layer. Collaborators see changes after a refresh, and activity is logged on cards rather than broadcast.",
      },
      {
        criterion: "Pricing",
        nimbus:
          "$0 forever. No per-seat billing, no user limits, no board limits.",
        competitor:
          "Free for up to 10 boards and 10 collaborators per workspace, then Standard from $5 and Premium from $10 per user per month (July 2026 list).",
      },
      {
        criterion: "Board limits",
        nimbus: "Unlimited boards on every plan, because there is only one plan.",
        competitor:
          "The free plan allows 10 boards per workspace — the most common reason teams upgrade.",
      },
      {
        criterion: "Boards and views",
        nimbus: "A realtime kanban board built around live collaboration.",
        competitor:
          "Kanban boards plus Timeline, Calendar, Table, Dashboard, and Map views on Premium.",
      },
      {
        criterion: "Roles and permissions",
        nimbus:
          "Three clear roles, owner, admin, and member, scoped per workspace. Explicit and quick to set up.",
        competitor:
          "Workspace admins on all plans, with org-wide permissions, SSO, and SCIM on Enterprise.",
      },
      {
        criterion: "Search",
        nimbus:
          "Full-text search across every issue, one keystroke away.",
        competitor:
          "Board and card search, with saved searches on Standard and above.",
      },
      {
        criterion: "Automation",
        nimbus:
          "Not available yet. Deliberately simple.",
        competitor:
          "Butler automations: 250 command runs per month free, 1,000 on Standard, unlimited on Premium.",
      },
      {
        criterion: "Apps and integrations",
        nimbus:
          "Not available yet. Deliberately simple.",
        competitor:
          "A Power-Up marketplace with hundreds of integrations, plus Atlassian Intelligence AI on Premium.",
      },
      {
        criterion: "Audit trail",
        nimbus:
          "Every move, edit, and invite lands in the activity log on every plan.",
        competitor:
          "Card activity is always visible, but org-wide audit logs arrive on Enterprise.",
      },
      {
        criterion: "Mobile",
        nimbus: "Responsive web app; no native apps yet.",
        competitor: "Native iOS and Android apps included with every plan.",
      },
      {
        criterion: "Support",
        nimbus:
          "Email support plus an open source community on GitHub.",
        competitor: "Atlassian community and help center on all plans; enterprise support with Enterprise.",
      },
      {
        criterion: "Setup time",
        nimbus:
          "Minutes: sign up, create a workspace, invite the team.",
        competitor:
          "Also minutes to start, but the free tier's 10-board and 10-collaborator caps arrive quickly for growing teams.",
      },
    ],
    nimbusPricing: [
      {
        name: "Nimbus",
        price: "$0 forever",
        note: "Free to use with unlimited boards, issues, and team members. Sign up and sign in from any browser; nothing to install and no servers to run.",
      },
    ],
    competitorPricing: [
      {
        name: "Trello Free",
        price: "$0",
        note: "Up to 10 boards and 10 collaborators per workspace, unlimited cards, 250 Butler automation runs per month.",
      },
      {
        name: "Trello Standard",
        price: "$5 / user / month",
        note: "Billed yearly ($6 monthly). Unlimited boards, custom fields, 1,000 Butler runs per month.",
      },
      {
        name: "Trello Premium",
        price: "$10 / user / month",
        note: "Billed yearly ($12.50 monthly). Adds Timeline, Calendar, Table, Dashboard, and Map views plus unlimited automation.",
      },
      {
        name: "Trello Enterprise",
        price: "From $17.50 / user / month",
        note: "Annual only, 50-seat minimum. Adds SSO, SCIM, org-wide permissions, and multi-board guests.",
      },
    ],
    nimbusFor: [
      {
        title: "You want realtime kanban at $0",
        body: "No per-seat billing, no board limits, no collaborator caps. Free to use, so the price never surprises you.",
      },
      {
        title: "You want live collaboration",
        body: "Cards, comments, and presence sync over WebSockets — everyone sees the board move at the same moment, no refresh required.",
      },
      {
        title: "Your team outgrew the free board",
        body: "The 10-board and 10-collaborator free wall never appears in Nimbus. Unlimited boards, unlimited members, still $0.",
      },
    ],
    competitorFor: [
      {
        title: "You want Timeline, Calendar, and Dashboard views",
        body: "These live on Premium at $10 per user per month. Nimbus is kanban-only for now.",
      },
      {
        title: "You depend on Power-Ups",
        body: "Trello's marketplace has hundreds of integrations. Nimbus intentionally ships with none yet.",
      },
      {
        title: "You need Atlassian governance",
        body: "Enterprise brings SSO, SCIM, org-wide permissions, and admin controls at 50+ seats.",
      },
    ],
    faq: [
      {
        q: "Is Nimbus cheaper than Trello?",
        a: "Yes. Nimbus is free to use, with unlimited boards, issues, and team members. Trello's free plan caps at 10 boards and 10 collaborators, then Standard costs $5 per user per month and Premium $10 per user per month billed yearly, at July 2026 list prices.",
      },
      {
        q: "Can Nimbus replace Trello?",
        a: "For kanban-first teams, yes — with live presence and realtime sync instead of refresh-based updates, and no per-seat cost. Teams that rely on Trello's Timeline, Calendar, Dashboard, or Table views, or its Power-Up marketplace, should weigh those before switching, since Nimbus is kanban-only and deliberately simple.",
      },
      {
        q: "Does Nimbus have the extra views Trello has?",
        a: "Not yet. Nimbus ships a realtime kanban board with workspaces, roles, search, labels, presence, and an activity log. Timeline, Calendar, and Dashboard views are not available today — those are Premium features on Trello too.",
      },
      {
        q: "Is Nimbus really free forever?",
        a: "Yes. Nimbus is free to use with no trial clock, no per-seat pricing, no board or issue limits, and no feature gates. Paid plans may be offered in the future, but there are none today.",
      },
      {
        q: "Which is better for a small team?",
        a: "For a team that wants realtime kanban with no cost ceiling, Nimbus. Trello's free tier is friendly, but the 10-board and 10-collaborator caps push growing teams to $5 or $10 per user per month before long.",
      },
    ],
  },
];

export function getComparison(slug: string): Comparison | undefined {
  return COMPARISONS.find((comparison) => comparison.slug === slug);
}
