export type KanbanIssue = {
  id: string;
  title: string;
  tag: string;
  tagColor: string;
  assignee: string;
};

export type KanbanColumn = {
  id: string;
  label: string;
  dot: string;
  issues: KanbanIssue[];
};

export const KANBAN: KanbanColumn[] = [
  {
    id: "todo",
    label: "Todo",
    dot: "bg-accent-sky",
    issues: [
      {
        id: "NIM-041",
        title: "Migrate auth to PKCE flow",
        tag: "Security",
        tagColor: "bg-accent-orange/25",
        assignee: "AL",
      },
      {
        id: "NIM-042",
        title: "Bulk-assign issues via cmd+k",
        tag: "UX",
        tagColor: "bg-accent-purple/25",
        assignee: "MR",
      },
      {
        id: "NIM-043",
        title: "Workspace audit log export",
        tag: "Infra",
        tagColor: "bg-accent-sky/25",
        assignee: "TK",
      },
    ],
  },
  {
    id: "in-progress",
    label: "In Progress",
    dot: "bg-accent-purple",
    issues: [
      {
        id: "NIM-038",
        title: "Realtime presence indicators",
        tag: "Feature",
        tagColor: "bg-accent-purple/25",
        assignee: "JL",
      },
      {
        id: "NIM-039",
        title: "JWT refresh token rotation",
        tag: "Auth",
        tagColor: "bg-accent-orange/25",
        assignee: "AL",
      },
      {
        id: "NIM-040",
        title: "RBAC role inheritance model",
        tag: "Infra",
        tagColor: "bg-accent-sky/25",
        assignee: "TK",
      },
    ],
  },
  {
    id: "review",
    label: "In Review",
    dot: "bg-accent-orange",
    issues: [
      {
        id: "NIM-035",
        title: "Sub-issue dependency graph",
        tag: "Feature",
        tagColor: "bg-accent-purple/25",
        assignee: "MR",
      },
      {
        id: "NIM-036",
        title: "Webhook delivery retries",
        tag: "Infra",
        tagColor: "bg-accent-sky/25",
        assignee: "JL",
      },
    ],
  },
  {
    id: "done",
    label: "Done",
    dot: "bg-accent-green",
    issues: [
      {
        id: "NIM-031",
        title: "Multi-tenant workspace isolation",
        tag: "Infra",
        tagColor: "bg-accent-sky/25",
        assignee: "TK",
      },
      {
        id: "NIM-032",
        title: "Invite flow + magic links",
        tag: "Auth",
        tagColor: "bg-accent-orange/25",
        assignee: "AL",
      },
      {
        id: "NIM-033",
        title: "Keyboard shortcut layer",
        tag: "UX",
        tagColor: "bg-accent-purple/25",
        assignee: "JL",
      },
    ],
  },
];
