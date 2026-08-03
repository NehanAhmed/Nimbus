export const ACCESS_TOKEN_EXPIRY = "15m" as const;
export const REFRESH_TOKEN_EXPIRY = "7d" as const;
export const BCRYPT_SALT_ROUNDS = 12;
export type WorkspaceRole = "owner" | "admin" | "member";

export const ISSUE_STATUSES = [
  "todo",
  "in_progress",
  "in_review",
  "done",
] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export const ISSUE_PRIORITIES = [
  "none",
  "low",
  "medium",
  "high",
  "urgent",
] as const;
export type IssuePriority = (typeof ISSUE_PRIORITIES)[number];

export const WORKSPACE_EVENTS = [
  "issue.created",
  "issue.updated",
  "issue.deleted",
  "label.created",
  "label.updated",
  "label.deleted",
  "member.added",
  "member.removed",
  "member.roleChanged",
  "workspace.created",
  "workspace.updated",
  "workspace.deleted",
] as const;
export type WorkspaceEventType = (typeof WORKSPACE_EVENTS)[number];

export const ISSUE_ACTIONS = [
  "created",
  "updated",
  "status_changed",
  "assigned",
  "unassigned",
  "label_added",
  "label_removed",
] as const;
export type IssueAction = (typeof ISSUE_ACTIONS)[number];

export const LABEL_NAME_MAX_LENGTH = 50;
export const LABEL_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
