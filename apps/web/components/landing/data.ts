type KanbanColumn = {
  id: string;
  label: string;
  color: string;
  issues: KanbanIssue[];
};

export type KanbanIssue = {
  id: string;
  title: string;
  tag: string;
  tagColor: string;
  assignee: string;
};

type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
  color: string;
};

type HowStep = {
  step: string;
  title: string;
  body: string;
};

export const KANBAN: KanbanColumn[] = [
  {
    id: "backlog",
    label: "Backlog",
    color: "#6b6b63",
    issues: [
      {
        id: "NIM-041",
        title: "Migrate auth to PKCE flow",
        tag: "Security",
        tagColor: "#e8d5b7",
        assignee: "AL",
      },
      {
        id: "NIM-042",
        title: "Bulk-assign issues via cmd+k",
        tag: "UX",
        tagColor: "#d4e8d7",
        assignee: "MR",
      },
      {
        id: "NIM-043",
        title: "Workspace audit log export",
        tag: "Infra",
        tagColor: "#d7e0f5",
        assignee: "TK",
      },
    ],
  },
  {
    id: "in-progress",
    label: "In Progress",
    color: "#b2c248",
    issues: [
      {
        id: "NIM-038",
        title: "Realtime presence indicators",
        tag: "Feature",
        tagColor: "#e5eab0",
        assignee: "JL",
      },
      {
        id: "NIM-039",
        title: "JWT refresh token rotation",
        tag: "Auth",
        tagColor: "#fce4d4",
        assignee: "AL",
      },
      {
        id: "NIM-040",
        title: "RBAC role inheritance model",
        tag: "Infra",
        tagColor: "#d7e0f5",
        assignee: "TK",
      },
    ],
  },
  {
    id: "review",
    label: "In Review",
    color: "#8b7fd4",
    issues: [
      {
        id: "NIM-035",
        title: "Sub-issue dependency graph",
        tag: "Feature",
        tagColor: "#e5eab0",
        assignee: "MR",
      },
      {
        id: "NIM-036",
        title: "Webhook delivery retries",
        tag: "Infra",
        tagColor: "#d7e0f5",
        assignee: "JL",
      },
    ],
  },
  {
    id: "done",
    label: "Done",
    color: "#3dba78",
    issues: [
      {
        id: "NIM-031",
        title: "Multi-tenant workspace isolation",
        tag: "Infra",
        tagColor: "#d7e0f5",
        assignee: "TK",
      },
      {
        id: "NIM-032",
        title: "Invite flow + magic links",
        tag: "Auth",
        tagColor: "#fce4d4",
        assignee: "AL",
      },
      {
        id: "NIM-033",
        title: "Keyboard shortcut layer",
        tag: "UX",
        tagColor: "#d4e8d7",
        assignee: "JL",
      },
    ],
  },
];

export const LOGOS = ["Vercel", "Supabase", "Railway", "Fly.io", "Render", "Neon"];

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "We replaced Jira in a weekend. The team was shipping without ceremony by Monday morning.",
    name: "Priya Nair",
    role: "Head of Engineering, Capsule",
    initials: "PN",
    color: "#d4e8d7",
  },
  {
    quote:
      "RBAC and multi-tenant isolation out of the box. That alone saved us two sprints of boilerplate.",
    name: "Marcus Reid",
    role: "CTO, Fieldwork Labs",
    initials: "MR",
    color: "#e5eab0",
  },
  {
    quote:
      'Realtime updates just work. No polling, no stale boards, no "did you refresh?" — finally.',
    name: "Alinta Watson",
    role: "Staff Engineer, Luma",
    initials: "AW",
    color: "#fce4d4",
  },
];

export const HOW_STEPS: HowStep[] = [
  {
    step: "01",
    title: "Create your workspace",
    body: "Spin up an isolated tenant in seconds. Custom domain, branding, and invite codes ready out of the box.",
  },
  {
    step: "02",
    title: "Invite your team",
    body: "Assign roles with fine-grained RBAC. Members, viewers, admins — each scoped precisely to what they need.",
  },
  {
    step: "03",
    title: "Track and ship",
    body: "Drag issues across a live kanban. Updates propagate in realtime — no refresh, no conflicts, no overhead.",
  },
];
