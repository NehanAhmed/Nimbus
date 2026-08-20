import type {
  IssueAction,
  IssuePriority,
  IssueStatus,
  IssueType,
} from "@nimbus/types/constants.js";
import {
  bulkIssuesSchema,
  createIssueSchema,
  reorderIssuesSchema,
  updateIssueSchema,
} from "@nimbus/types/schemas/issue.js";
import { apiFetch, ApiError } from "../../../lib/api";

/** A label embedded in an issue's `labels` array. */
export interface IssueLabel {
  id: string;
  name: string;
  color: string;
}

/** An issue row as returned by `GET /workspace/:ref/issues` (list items). */
export interface IssueSummary {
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
  type: IssueType;
  /** Integer story points (0–100); null = unestimated. */
  estimate: number | null;
  /** When the issue was last completed (status → done); null otherwise. */
  completedAt: string | null;
  /** ISO-8601 timestamps for the planning window; null when unset. */
  startDate: string | null;
  dueDate: string | null;
  /** The sprint this issue belongs to; null = backlog. */
  sprintId: string | null;
  /** True when another issue is blocking this one (roadmap #16). */
  blocked: boolean;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  labels: IssueLabel[];
}

/** A member reference resolved on the issue detail endpoint. */
export interface IssueUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

/** An issue as returned by `GET /workspace/:ref/issues/:issueId`. */
export interface IssueDetail extends Omit<IssueSummary, "labels"> {
  assignee: IssueUser | null;
  creator: IssueUser;
  labels: IssueLabel[];
}

/** The generic paginated envelope returned by list + activity endpoints. */
export interface Paginated<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

/** Metadata carried by an activity entry; its shape varies by `action`. */
export interface IssueActivityMeta {
  from?: string | null;
  to?: string | null;
  labelId?: string;
  labelName?: string | null;
  title?: { from: string; to: string };
  description?: { from: string | null; to: string | null };
  priority?: { from: IssuePriority; to: IssuePriority };
  type?: { from: IssueType; to: IssueType };
  estimate?: { from: number | null; to: number | null };
  startDate?: { from: string | null; to: string | null };
  dueDate?: { from: string | null; to: string | null };
}

/** An activity entry as returned by `GET .../issues/:issueId/activity`. */
export interface IssueActivityEntry {
  id: string;
  issueId: string;
  action: IssueAction;
  meta: IssueActivityMeta | null;
  createdAt: string;
  user: { id: string; name: string; avatarUrl: string | null };
}

/** Query params accepted by `GET /workspace/:ref/issues`. */
export interface IssueFilters {
  status?: IssueStatus;
  priority?: IssuePriority;
  type?: IssueType;
  assigneeId?: string;
  labelId?: string;
  search?: string;
  /** Inclusive due-date window (ISO-8601); pairs with `dueAfter`/`dueBefore`. */
  dueAfter?: string;
  dueBefore?: string;
  /** Inclusive estimate window (story points); unset estimates never match. */
  estimateMin?: number;
  estimateMax?: number;
  limit?: number;
  offset?: number;
}

/** Input to `POST /workspace/:ref/issues`, validated against the shared schema. */
export interface CreateIssueInput {
  title: string;
  description?: string | null;
  status?: IssueStatus;
  priority?: IssuePriority;
  type?: IssueType;
  estimate?: number | null;
  assigneeId?: string | null;
  labelIds?: string[];
  /** ISO-8601 or null (explicitly clear). */
  startDate?: string | null;
  dueDate?: string | null;
  /** Create directly into a sprint; omitted = backlog. */
  sprintId?: string;
}

/** Input to `PATCH /workspace/:ref/issues/:issueId`. `labelIds` replaces the full set. */
export interface UpdateIssueInput {
  title?: string;
  description?: string | null;
  status?: IssueStatus;
  priority?: IssuePriority;
  type?: IssueType;
  /** Integer or null (explicitly clear the estimate). */
  estimate?: number | null;
  assigneeId?: string | null;
  labelIds?: string[];
  startDate?: string | null;
  dueDate?: string | null;
}

/** The fields whose order determines the cache key; kept in sync with `IssueFilters`. */
const FILTER_KEYS = [
  "status",
  "priority",
  "type",
  "assigneeId",
  "labelId",
  "search",
  "dueAfter",
  "dueBefore",
  "estimateMin",
  "estimateMax",
  "limit",
  "offset",
] as const;

/** Builds a deterministic query string so equal filter objects produce equal URLs. */
function buildIssueQueryString(filters: IssueFilters): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Stable serialization of a filter set, used as the query cache key suffix. */
export function serializeIssueFilters(filters: IssueFilters): string {
  return buildIssueQueryString(filters).slice(1);
}

/** `GET /workspace/:ref/issues` — paginated, newest first, with labels resolved. */
export function fetchIssues(
  workspaceRef: string,
  filters: IssueFilters = {},
): Promise<Paginated<IssueSummary>> {
  return apiFetch<Paginated<IssueSummary>>(
    `/workspace/${workspaceRef}/issues${buildIssueQueryString(filters)}`,
  );
}

/** `GET /workspace/:ref/issues/:issueId` — a single issue with creator/assignee resolved. */
export function fetchIssue(
  workspaceRef: string,
  issueId: string,
): Promise<IssueDetail> {
  return apiFetch<IssueDetail>(`/workspace/${workspaceRef}/issues/${issueId}`);
}

/** `GET /workspace/:ref/issues/:issueId/activity` — the issue's activity feed. */
export function fetchIssueActivity(
  workspaceRef: string,
  issueId: string,
  filters: { limit?: number; offset?: number } = {},
): Promise<Paginated<IssueActivityEntry>> {
  return apiFetch<Paginated<IssueActivityEntry>>(
    `/workspace/${workspaceRef}/issues/${issueId}/activity${buildIssueQueryString(filters)}`,
  );
}

/** `POST /workspace/:ref/issues` — creates an issue. */
export function createIssue(
  workspaceRef: string,
  input: CreateIssueInput,
): Promise<IssueSummary> {
  const parsed = createIssueSchema.parse(input);
  return apiFetch<IssueSummary>(`/workspace/${workspaceRef}/issues`, {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}

/** `PATCH /workspace/:ref/issues/:issueId` — partial issue update. */
export function updateIssue(
  workspaceRef: string,
  issueId: string,
  input: UpdateIssueInput,
): Promise<IssueSummary> {
  const parsed = updateIssueSchema.parse(input);
  return apiFetch<IssueSummary>(
    `/workspace/${workspaceRef}/issues/${issueId}`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed),
    },
  );
}

/** `DELETE /workspace/:ref/issues/:issueId` — deletes an issue (creator or admin). */
export function deleteIssue(
  workspaceRef: string,
  issueId: string,
): Promise<IssueSummary> {
  return apiFetch<IssueSummary>(
    `/workspace/${workspaceRef}/issues/${issueId}`,
    {
      method: "DELETE",
    },
  );
}

/** Input to `PATCH /workspace/:ref/issues/reorder`. */
export interface ReorderIssuesInput {
  status: IssueStatus;
  issueIds: string[];
}

/** Result of `PATCH /workspace/:ref/issues/reorder`. */
export interface ReorderIssuesResult {
  status: IssueStatus;
  issueIds: string[];
}

/**
 * `PATCH /workspace/:ref/issues/reorder` — persists one status column's
 * ordering. Every listed issue is moved into `status` and assigned a sequential
 * `position`, so a single call covers both a cross-column move and an
 * intra-column reorder.
 */
export function reorderIssues(
  workspaceRef: string,
  input: ReorderIssuesInput,
): Promise<ReorderIssuesResult> {
  const parsed = reorderIssuesSchema.parse(input);
  return apiFetch<ReorderIssuesResult>(
    `/workspace/${workspaceRef}/issues/reorder`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed),
    },
  );
}

/** One bulk mutation to apply to a set of issues (roadmap #11). */
export type BulkIssueAction =
  | { kind: "delete" }
  | { kind: "assign"; assigneeId: string | null }
  | { kind: "status"; status: IssueStatus }
  | { kind: "priority"; priority: IssuePriority }
  | { kind: "type"; type: IssueType }
  | { kind: "estimate"; estimate: number | null }
  | { kind: "labels"; labelIds: string[] }
  | { kind: "sprint"; sprintId: string | null };

/** Input to `PATCH /workspace/:ref/issues/bulk`. */
export interface BulkIssuesInput {
  issueIds: string[];
  action: BulkIssueAction;
}

/** Result of `PATCH /workspace/:ref/issues/bulk`. */
export type BulkIssuesResult = { deleted: number } | { updated: number };

/**
 * `PATCH /workspace/:ref/issues/bulk` — applies one action (delete / assign /
 * status / priority / labels / sprint) to up to 50 issues in a single request.
 */
export function bulkUpdateIssues(
  workspaceRef: string,
  input: BulkIssuesInput,
): Promise<BulkIssuesResult> {
  const parsed = bulkIssuesSchema.parse(input);
  return apiFetch<BulkIssuesResult>(
    `/workspace/${workspaceRef}/issues/bulk`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed),
    },
  );
}

export type ExportFormat = "csv" | "json" | "markdown";

/** Builds a URL query string from filter values (skips empty/undefined). */
function toQueryString(filters: IssueFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * `GET /workspace/:ref/issues/export/:format` — downloads every issue matching
 * `filters` in the given format and saves it as a file. Uses `fetch` (not
 * `apiFetch`) because the response is a raw attachment, not the JSON envelope.
 */
export async function exportIssues(
  workspaceRef: string,
  format: ExportFormat,
  filters: IssueFilters = {},
): Promise<void> {
  const response = await fetch(
    `${import.meta.env.VITE_API_URL ?? "/api"}/workspace/${workspaceRef}/issues/export/${format}${toQueryString(filters)}`,
    { credentials: "include" },
  );

  if (!response.ok) {
    let message = `Export failed with status ${response.status}`;
    try {
      const body = await response.json();
      if (typeof body?.message === "string") message = body.message;
    } catch {
      // Non-JSON body — keep the status message.
    }
    throw new ApiError(response.status, message);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const filename =
    disposition.match(/filename="?([^";]+)"?/)?.[1] ??
    `nimbus-issues.${format}`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
