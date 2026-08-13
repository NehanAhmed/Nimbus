import { and, eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { issues, workspaceCounters } from "../db/schema.js";
import { parseIssueRef } from "./params.js";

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
