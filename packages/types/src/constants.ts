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
  "issue.reordered",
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
] as const;
export type WorkspaceEventType = (typeof WORKSPACE_EVENTS)[number];

export const NOTIFICATION_TYPES = [
  "assigned",
  "mentioned",
  "status_changed",
  "commented",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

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
