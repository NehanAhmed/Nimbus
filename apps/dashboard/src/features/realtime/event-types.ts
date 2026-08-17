import type {
  IssuePriority,
  IssueStatus,
  NotificationType,
  WorkspaceRole,
} from "@nimbus/types/constants.js";
import { WORKSPACE_EVENTS } from "@nimbus/types/constants.js";

/**
 * Raw DB rows delivered in realtime event payloads. These mirror the API
 * schema exactly and deliberately carry NO nested relations — an issue event
 * has no `labels`/`assignee`/`creator`, so the client must reconcile those
 * from its own cache (see `cache-sync.ts`).
 */

export interface IssueRow {
  id: string;
  workspaceId: string;
  /** Per-workspace sequence surfaced as `NB-123` (see `formatIssueKey`). */
  number: number;
  /** Manual ordering within a status column; the board seeds columns from it. */
  position: number;
  title: string;
  description: string | null;
  status: IssueStatus;
  priority: IssuePriority;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabelRow {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
}

export interface MemberRow {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
}

export interface WorkspaceRow {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

/**
 * A comment row as delivered by realtime events. `workspaceId` is added by the
 * server so the client can route the event to the right workspace cache (the
 * DB row itself carries only `issueId`). The `author` reference ships on the
 * created/updated payloads (the thread UI needs the name); the deleted payload
 * carries `deletedCommentIds` instead.
 */
export interface CommentRow {
  id: string;
  workspaceId: string;
  issueId: string;
  authorId: string;
  body: string;
  parentCommentId: string | null;
  createdAt: string;
  updatedAt: string;
  author?: { id: string; name: string };
  deletedCommentIds?: string[];
}

/** The result of a column reorder. `workspaceId` is added by the server so the
 * client can route the event to the right workspace's issue caches; the column
 * ids are the full persisted order for `status`.
 */
export interface IssueReorderRow {
  workspaceId: string;
  status: IssueStatus;
  issueIds: string[];
}

/**
 * A notification row as delivered by realtime events. Always targeted at the
 * recipient via `targetUserId`, so only the recipient's socket receives it.
 * `actorName` is resolved server-side so the bell can render without a follow-up
 * fetch; the client invalidates the notification feed (which joins issue +
 * workspace + actor) rather than patching this bare row in place.
 */
export interface NotificationRow {
  id: string;
  userId: string;
  workspaceId: string;
  issueId: string;
  actorId: string | null;
  actorName: string | null;
  type: NotificationType;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

/** Every realtime event, discriminated by `type`. */
export type WorkspaceEvent =
  | { type: "issue.created"; data: IssueRow }
  | { type: "issue.updated"; data: IssueRow }
  | { type: "issue.deleted"; data: IssueRow }
  | { type: "issue.reordered"; data: IssueReorderRow }
  | { type: "label.created"; data: LabelRow }
  | { type: "label.updated"; data: LabelRow }
  | { type: "label.deleted"; data: LabelRow }
  | { type: "member.added"; data: MemberRow }
  | { type: "member.roleChanged"; data: MemberRow }
  | { type: "member.removed"; data: MemberRow }
  | { type: "comment.created"; data: CommentRow }
  | { type: "comment.updated"; data: CommentRow }
  | { type: "comment.deleted"; data: CommentRow }
  | { type: "notification.created"; data: NotificationRow }
  | { type: "workspace.created"; data: WorkspaceRow }
  | { type: "workspace.updated"; data: WorkspaceRow }
  | { type: "workspace.deleted"; data: WorkspaceRow };

export type WorkspaceEventTypeWithData = WorkspaceEvent["type"];

const EVENT_TYPES: ReadonlySet<string> = new Set<string>(WORKSPACE_EVENTS);

/**
 * Type guard for server → client events. The server only ever sends well-formed
 * frames, but the transport layer validates anyway so a malformed or future
 * payload can never crash the cache-sync pipeline: the `data` row is checked
 * against its event type's shape, so consumers can trust both `type` and `data`
 * once this returns true.
 */
export function isWorkspaceEvent(value: unknown): value is WorkspaceEvent {
  if (!isRecord(value)) return false;
  const type = value.type;
  if (typeof type !== "string" || !EVENT_TYPES.has(type)) return false;
  const data = value.data;
  switch (type) {
    case "issue.created":
    case "issue.updated":
    case "issue.deleted":
      return isIssueRow(data);
    case "issue.reordered":
      return isIssueReorderRow(data);
    case "label.created":
    case "label.updated":
    case "label.deleted":
      return isLabelRow(data);
    case "member.added":
    case "member.roleChanged":
    case "member.removed":
      return isMemberRow(data);
    case "comment.created":
    case "comment.updated":
    case "comment.deleted":
      return isCommentRow(data);
    case "notification.created":
      return isNotificationRow(data);
    case "workspace.created":
    case "workspace.updated":
    case "workspace.deleted":
      return isWorkspaceRow(data);
    default:
      return false;
  }
}

/** Guard helpers per row shape; each tolerates extra fields on the payload. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isIssueRow(value: unknown): value is IssueRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.workspaceId === "string" &&
    typeof value.number === "number" &&
    typeof value.position === "number" &&
    typeof value.title === "string" &&
    typeof value.status === "string" &&
    typeof value.priority === "string"
  );
}

export function isIssueReorderRow(value: unknown): value is IssueReorderRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.workspaceId === "string" &&
    typeof value.status === "string" &&
    Array.isArray(value.issueIds) &&
    value.issueIds.every((id) => typeof id === "string")
  );
}

export function isLabelRow(value: unknown): value is LabelRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.workspaceId === "string" &&
    typeof value.name === "string" &&
    typeof value.color === "string"
  );
}

export function isMemberRow(value: unknown): value is MemberRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.workspaceId === "string" &&
    typeof value.userId === "string" &&
    typeof value.role === "string"
  );
}

export function isWorkspaceRow(value: unknown): value is WorkspaceRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.slug === "string"
  );
}

export function isCommentRow(value: unknown): value is CommentRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.issueId === "string" &&
    typeof value.body === "string"
  );
}

export function isNotificationRow(value: unknown): value is NotificationRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.userId === "string" &&
    typeof value.workspaceId === "string" &&
    typeof value.issueId === "string" &&
    typeof value.type === "string" &&
    typeof value.createdAt === "string"
  );
}
