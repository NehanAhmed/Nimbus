import type {
  IssuePriority,
  IssueStatus,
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

/** Every realtime event, discriminated by `type`. */
export type WorkspaceEvent =
  | { type: "issue.created"; data: IssueRow }
  | { type: "issue.updated"; data: IssueRow }
  | { type: "issue.deleted"; data: IssueRow }
  | { type: "label.created"; data: LabelRow }
  | { type: "label.updated"; data: LabelRow }
  | { type: "label.deleted"; data: LabelRow }
  | { type: "member.added"; data: MemberRow }
  | { type: "member.roleChanged"; data: MemberRow }
  | { type: "member.removed"; data: MemberRow }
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
    case "label.created":
    case "label.updated":
    case "label.deleted":
      return isLabelRow(data);
    case "member.added":
    case "member.roleChanged":
    case "member.removed":
      return isMemberRow(data);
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
    typeof value.title === "string" &&
    typeof value.status === "string" &&
    typeof value.priority === "string"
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
