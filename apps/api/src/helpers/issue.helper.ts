import { and, eq, gte, inArray, lte, sql, type SQL } from "drizzle-orm";
import { type AnyPgColumn } from "drizzle-orm/pg-core";
import { db } from "../db/index.js";
import { issueLabels, issues, issueLinks, sprintIssues, workspaceCounters } from "../db/schema.js";
import { parseIssueRef } from "./params.js";
import type { IssueQuery } from "@nimbus/types/schemas/issue.js";
import type { IssueStatus } from "@nimbus/types/constants.js";

/**
 * `true` when the issue has at least one incoming `blocks` link (i.e. another
 * issue is blocking it). Used to flag blocked cards in list/detail responses
 * and to report the state after a `blocks` link is removed (roadmap #16).
 * Accepts either a raw UUID string or an `issues.id` column reference.
 */
export const isIssueBlocked = (issueId: string | AnyPgColumn) =>
  sql<boolean>`EXISTS (SELECT 1 FROM ${issueLinks} WHERE ${issueLinks.targetIssueId} = ${issueId} AND ${issueLinks.type} = 'blocks')`;

export const getWorkspaceIssue = async (issueId: string, workspaceId: string) => {
  const [issue] = await db
    .select()
    .from(issues)
    .where(and(eq(issues.id, issueId), eq(issues.workspaceId, workspaceId)));

  return issue;
};

/**
 * Atomically claims the next per-workspace issue number. The counter row is
 * created lazily (`ON CONFLICT DO NOTHING`) then incremented with a single
 * `UPDATE ... RETURNING` — race-free without transactions, because two
 * concurrent creates serialize on the row lock and each sees a distinct value.
 */
export const nextIssueNumber = async (workspaceId: string): Promise<number> => {
  await db
    .insert(workspaceCounters)
    .values({ workspaceId, lastIssueNumber: 0 })
    .onConflictDoNothing();

  const [row] = await db
    .update(workspaceCounters)
    .set({
      lastIssueNumber: sql`${workspaceCounters.lastIssueNumber} + 1`,
    })
    .where(eq(workspaceCounters.workspaceId, workspaceId))
    .returning({ lastIssueNumber: workspaceCounters.lastIssueNumber });

  return row?.lastIssueNumber ?? 1;
};

/**
 * Resolves an issue by its `:issueRef` route param (UUID or `NB-123` key),
 * scoped to the workspace. Returns the full row or `undefined` when it does
 * not exist in the workspace.
 */
export const getWorkspaceIssueByRef = async (
  ref: string | string[],
  workspaceId: string,
) => {
  const parsed = parseIssueRef(ref);
  if (!parsed) return undefined;

  const [issue] =
    parsed.kind === "uuid"
      ? await db
          .select()
          .from(issues)
          .where(and(eq(issues.id, parsed.id), eq(issues.workspaceId, workspaceId)))
      : await db
          .select()
          .from(issues)
          .where(
            and(
              eq(issues.number, parsed.number),
              eq(issues.workspaceId, workspaceId),
            ),
          );

  return issue;
};

/**
 * The sprint an issue currently belongs to, or `null` when it is in backlog.
 * One small query per issue — used where `.returning()` cannot carry the
 * joined `sprintId` (create/update flows) so realtime rows stay consistent
 * with the list endpoint.
 */
export const getIssueSprintId = async (
  issueId: string,
): Promise<string | null> => {
  const [row] = await db
    .select({ sprintId: sprintIssues.sprintId })
    .from(sprintIssues)
    .where(eq(sprintIssues.issueId, issueId));

  return row?.sprintId ?? null;
};

/**
 * Computes the position for an issue appended to the bottom of a status
 * column. Duplicate positions are tolerated (list ordering breaks ties with
 * `createdAt DESC`), and a later reorder normalizes them — so this read is
 * intentionally not atomic.
 */
export const nextPositionInColumn = async (
  workspaceId: string,
  status: IssueStatus,
): Promise<number> => {
  const [row] = await db
    .select({ max: sql<number>`COALESCE(MAX(${issues.position}), 0)` })
    .from(issues)
    .where(
      and(eq(issues.workspaceId, workspaceId), eq(issues.status, status)),
    );

  return (row?.max ?? 0) + 1;
};

/**
 * The sprint each of the given issues belongs to, as a map keyed by issue id
 * (`null` = backlog). One query for the whole set — the bulk-operation
 * counterpart to `getIssueSprintId`.
 */
export const listIssuesSprintIds = async (
  issueIds: string[],
): Promise<Map<string, string | null>> => {
  if (issueIds.length === 0) return new Map();

  const rows = await db
    .select({ issueId: sprintIssues.issueId, sprintId: sprintIssues.sprintId })
    .from(sprintIssues)
    .where(inArray(sprintIssues.issueId, issueIds));

  const map = new Map<string, string | null>();
  for (const id of issueIds) map.set(id, null);
  for (const row of rows) map.set(row.issueId, row.sprintId);
  return map;
};

/** The parsed shape of `issueQuerySchema` minus pagination, shared by list and export. */
export type IssueQueryFilters = Omit<IssueQuery, "limit" | "offset">;

/**
 * Builds the Drizzle WHERE clauses for a workspace issue query. Shared by
 * `listIssues` and the export endpoint so both honour exactly the same filter
 * semantics (status/priority/type/assignee/label/search/due window/estimate
 * window). The workspace scope is always the first predicate.
 */
export const buildIssueFilters = (
  workspaceId: string,
  parsed: IssueQueryFilters,
): SQL[] => {
  const filters: SQL[] = [eq(issues.workspaceId, workspaceId)];

  const {
    status,
    priority,
    type,
    assigneeId,
    labelId,
    search,
    estimateMin,
    estimateMax,
  } = parsed;
  const dueAfter = parsed.dueAfter ? new Date(parsed.dueAfter) : undefined;
  const dueBefore = parsed.dueBefore ? new Date(parsed.dueBefore) : undefined;

  if (status) {
    filters.push(eq(issues.status, status));
  }
  if (priority) {
    filters.push(eq(issues.priority, priority));
  }
  if (type) {
    filters.push(eq(issues.type, type));
  }
  // Inclusive estimate window; unset estimates never match a range. The
  // notNull guard is implied by `gte`/`lte` on a nullable column, but kept
  // explicit so the intent (a range implies "estimated") is obvious.
  if (estimateMin !== undefined) {
    filters.push(
      sql`${issues.estimate} IS NOT NULL AND ${issues.estimate} >= ${estimateMin}`,
    );
  }
  if (estimateMax !== undefined) {
    filters.push(
      sql`${issues.estimate} IS NOT NULL AND ${issues.estimate} <= ${estimateMax}`,
    );
  }
  if (assigneeId) {
    filters.push(eq(issues.assigneeId, assigneeId));
  }
  if (labelId) {
    const labeledIssueIds = db
      .select({ issueId: issueLabels.issueId })
      .from(issueLabels)
      .where(eq(issueLabels.labelId, labelId));
    filters.push(inArray(issues.id, labeledIssueIds));
  }
  if (dueAfter) {
    filters.push(gte(issues.dueDate, dueAfter));
  }
  if (dueBefore) {
    filters.push(lte(issues.dueDate, dueBefore));
  }
  if (search) {
    const escaped = search.replace(/[\\%_]/g, (m) => `\\${m}`);
    filters.push(
      sql`(${issues.searchVector} @@ websearch_to_tsquery('english', ${search}) or (coalesce(${issues.title}, '') || ' ' || coalesce(${issues.description}, '')) ilike ${`%${escaped}%`})`,
    );
  }

  return filters;
};
