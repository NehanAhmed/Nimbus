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

export const ISSUE_TYPES = [
  "bug",
  "task",
  "feature",
  "epic",
  "story",
] as const;
export type IssueType = (typeof ISSUE_TYPES)[number];

/**
 * Link types between issues (roadmap #16). `blocked_by` is the canonical
 * author-facing form; the API normalizes it into a reversed `blocks` row so
 * `issue_links.type` only ever stores `blocks | related | duplicates`. A
 * `blocks` row is what drives the "blocked" flag on the target issue.
 */
export const ISSUE_LINK_TYPES = [
  "blocked_by",
  "blocks",
  "related",
  "duplicates",
] as const;
export type IssueLinkType = (typeof ISSUE_LINK_TYPES)[number];

/** Inclusive bounds for an issue's estimate, in story points. */
export const ESTIMATE_MIN = 0;
export const ESTIMATE_MAX = 100;

export const WORKSPACE_EVENTS = [
  "issue.created",
  "issue.updated",
  "issue.deleted",
  "issue.reordered",
  "sprint.created",
  "sprint.updated",
  "sprint.deleted",
  "sprint.issue.added",
  "sprint.issue.removed",
  "label.created",
  "label.updated",
  "label.deleted",
  "comment.created",
  "comment.updated",
  "comment.deleted",
  "notification.created",
  "member.added",
  "member.removed",
  "member.roleChanged",
  "workspace.created",
  "workspace.updated",
  "workspace.deleted",
  "template.created",
  "template.updated",
  "template.deleted",
  "template.applied",
  "issue.link.added",
  "issue.link.removed",
  "issue.unblocked",
  "view.created",
  "view.updated",
  "view.deleted",
] as const;
export type WorkspaceEventType = (typeof WORKSPACE_EVENTS)[number];

/**
 * How often a recurring template generates a new issue. `none` disables
 * recurrence; the others advance `next_run_at` on the scheduler's cadence.
 */
export const RECURRENCE_FREQUENCIES = [
  "none",
  "daily",
  "weekly",
  "monthly",
] as const;
export type RecurrenceFrequency = (typeof RECURRENCE_FREQUENCIES)[number];

export const NOTIFICATION_TYPES = [
  "assigned",
  "mentioned",
  "status_changed",
  "commented",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/**
 * Workspace-scoped audit events (see the `workspace_audit_log` table). Unlike
 * the issue-scoped `activity_log`, these capture administrative actions across
 * the workspace: membership, invites, labels, and workspace settings.
 */
export const WORKSPACE_AUDIT_ACTIONS = [
  "workspace_created",
  "workspace_renamed",
  "member_joined",
  "member_role_changed",
  "member_removed",
  "invite_created",
  "invite_revoked",
  "label_deleted",
] as const;
export type WorkspaceAuditAction = (typeof WORKSPACE_AUDIT_ACTIONS)[number];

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

/** Prefix for human-readable issue keys shown as `NB-123`. */
export const ISSUE_KEY_PREFIX = "NB" as const;

export const COMMENT_MAX_LENGTH = 10000;
export const COMMENT_MIN_LENGTH = 1;

export const SPRINT_NAME_MAX_LENGTH = 100;
export const SPRINT_GOAL_MAX_LENGTH = 1000;

// One-time email tokens (email verification / password reset). Stored hashed
// (SHA-256) in the `auth_tokens` table, never as plaintext.
export const VERIFICATION_TOKEN_BYTES = 32;
export const EMAIL_VERIFICATION_TOKEN_TTL_MS = 86_400_000; // 24 hours
export const PASSWORD_RESET_TOKEN_TTL_MS = 3_600_000; // 60 minutes

export const AUTH_TOKEN_TYPES = [
  "email_verification",
  "password_reset",
] as const;
export type AuthTokenType = (typeof AUTH_TOKEN_TYPES)[number];
