import { Request, Response } from "express";
import { and, count, eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  issueLabels,
  issues,
  labels,
  sprintIssues,
  sprints,
  usersTable,
} from "../db/schema.js";
import { sendSuccess } from "../helpers/api.helper.js";

const DONE = "done";

/**
 * All analytics are scoped to a single workspace (already resolved by
 * `requireWorkspaceRole`). Queries are grouped aggregates — no N+1 — and the
 * only join tables are `labels`/`users` for display names.
 */

export const getWorkspaceAnalytics = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const [totalRow, openRow, doneRow, cycleRow, openEstimateRow] =
    await Promise.all([
      db
        .select({ value: count(issues.id) })
        .from(issues)
        .where(eq(issues.workspaceId, workspaceId)),
      db
        .select({ value: count(issues.id) })
        .from(issues)
        .where(
          and(
            eq(issues.workspaceId, workspaceId),
            sql`${issues.status} <> ${DONE}`,
          ),
        ),
      db
        .select({ value: count(issues.id) })
        .from(issues)
        .where(
          and(
            eq(issues.workspaceId, workspaceId),
            eq(issues.status, DONE),
          ),
        ),
      db
        .select({
          value: sql<number>`COALESCE(
            AVG(
              EXTRACT(EPOCH FROM (
                COALESCE(${issues.completedAt}, ${issues.updatedAt})
                - ${issues.createdAt}
              )) / 86400.0
            ),
            0
          )`,
        })
        .from(issues)
        .where(
          and(
            eq(issues.workspaceId, workspaceId),
            eq(issues.status, DONE),
          ),
        ),
      db
        .select({
          value: sql<number>`COALESCE(SUM(${issues.estimate}), 0)`,
        })
        .from(issues)
        .where(
          and(
            eq(issues.workspaceId, workspaceId),
            sql`${issues.status} <> ${DONE}`,
          ),
        ),
    ]);

  const total = totalRow[0]?.value ?? 0;
  const done = doneRow[0]?.value ?? 0;
  const open = openRow[0]?.value ?? 0;

  const overview = {
    total,
    open,
    done,
    completionRate: total > 0 ? Math.round((done / total) * 100) : 0,
    avgCycleTimeDays: Math.max(0, Number(cycleRow[0]?.value ?? 0)).toFixed(1),
    openEstimateTotal: Number(openEstimateRow[0]?.value ?? 0),
  };

  const [statusRows, priorityRows, typeRows, labelRows, workloadRows, velocityRows] =
    await Promise.all([
      db
        .select({ status: issues.status, value: count(issues.id) })
        .from(issues)
        .where(eq(issues.workspaceId, workspaceId))
        .groupBy(issues.status)
        .orderBy(sql`${issues.status}`),
      db
        .select({ priority: issues.priority, value: count(issues.id) })
        .from(issues)
        .where(eq(issues.workspaceId, workspaceId))
        .groupBy(issues.priority)
        .orderBy(sql`${issues.priority}`),
      db
        .select({ type: issues.type, value: count(issues.id) })
        .from(issues)
        .where(eq(issues.workspaceId, workspaceId))
        .groupBy(issues.type)
        .orderBy(sql`${issues.type}`),
      db
        .select({
          labelId: labels.id,
          name: labels.name,
          color: labels.color,
          value: count(issueLabels.issueId),
        })
        .from(issueLabels)
        .innerJoin(labels, eq(labels.id, issueLabels.labelId))
        .innerJoin(issues, eq(issues.id, issueLabels.issueId))
        .where(eq(issues.workspaceId, workspaceId))
        .groupBy(labels.id, labels.name, labels.color)
        .orderBy(sql`count(${issueLabels.issueId}) DESC`),
      db
        .select({
          assigneeId: issues.assigneeId,
          name: usersTable.name,
          avatarUrl: usersTable.avatarUrl,
          value: count(issues.id),
          estimateTotal: sql<number>`COALESCE(SUM(${issues.estimate}), 0)`,
        })
        .from(issues)
        .leftJoin(usersTable, eq(usersTable.id, issues.assigneeId))
        .where(
          and(
            eq(issues.workspaceId, workspaceId),
            sql`${issues.assigneeId} IS NOT NULL`,
          ),
        )
        .groupBy(issues.assigneeId, usersTable.name, usersTable.avatarUrl)
        .orderBy(sql`count(${issues.id}) DESC`),
      db
        .select({
          week: sql<string>`TO_CHAR(${issues.completedAt}, 'IYYY-"W"IW')`,
          value: count(issues.id),
        })
        .from(issues)
        .where(
          and(
            eq(issues.workspaceId, workspaceId),
            eq(issues.status, DONE),
            sql`${issues.completedAt} IS NOT NULL`,
          ),
        )
        .groupBy(sql`TO_CHAR(${issues.completedAt}, 'IYYY-"W"IW')`),
    ]);

  const velocityByWeek = new Map(velocityRows.map((row) => [row.week, row.value]));

  const velocity = lastEightIsoWeeks().map((week) => ({
    week,
    count: velocityByWeek.get(week) ?? 0,
  }));

  const burndown = await buildBurndown(workspaceId);

  sendSuccess(
    res,
    {
      overview,
      statusDistribution: statusRows,
      priorityDistribution: priorityRows,
      typeDistribution: typeRows,
      labelDistribution: labelRows,
      workload: workloadRows,
      velocity,
      burndown,
    },
    "Analytics retrieved successfully",
  );
};

/** Returns the last 8 ISO week labels (e.g. `2026-W33`), oldest first. */
function lastEightIsoWeeks(): string[] {
  const weeks: string[] = [];
  const now = new Date();
  for (let i = 7; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i * 7);
    weeks.push(isoWeek(d));
  }
  return weeks;
}

/** Formats a date as its ISO-8601 week label. */
function isoWeek(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/**
 * Daily ideal vs. actual remaining points for the active sprint, or `null`
 * when the workspace has no active sprint. `actual` is `totalPoints` minus the
 * cumulative estimate of issues completed on or before each day, clamped at 0.
 */
async function buildBurndown(
  workspaceId: string,
): Promise<Burndown | null> {
  const [activeSprint] = await db
    .select()
    .from(sprints)
    .where(
      and(
        eq(sprints.workspaceId, workspaceId),
        eq(sprints.isActive, true),
      ),
    );

  if (!activeSprint || !activeSprint.startDate || !activeSprint.endDate) {
    return null;
  }

  const sprintRows = await db
    .select({
      estimate: issues.estimate,
      completedAt: issues.completedAt,
    })
    .from(sprintIssues)
    .innerJoin(issues, eq(issues.id, sprintIssues.issueId))
    .where(eq(sprintIssues.sprintId, activeSprint.id));

  const totalPoints = sprintRows.reduce(
    (sum, row) => sum + (row.estimate ?? 0),
    0,
  );

  const start = new Date(activeSprint.startDate);
  const end = new Date(activeSprint.endDate);
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(0, 0, 0, 0);
  const dayCount = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / 86400000) + 1,
  );

  const completedByDay = new Array<number>(dayCount).fill(0);
  for (const row of sprintRows) {
    if (row.completedAt && row.estimate != null) {
      const completed = new Date(row.completedAt);
      completed.setUTCHours(0, 0, 0, 0);
      const dayIndex = Math.floor(
        (completed.getTime() - start.getTime()) / 86400000,
      );
      if (dayIndex >= 0 && dayIndex < dayCount) {
        completedByDay[dayIndex] = (completedByDay[dayIndex] ?? 0) + row.estimate;
      }
    }
  }

  let completedSoFar = 0;
  const actual = completedByDay.map((points) => {
    completedSoFar += points;
    return Math.max(0, totalPoints - completedSoFar);
  });

  const ideal = Array.from({ length: dayCount }, (_, i) => {
    if (dayCount <= 1) return i === 0 ? totalPoints : 0;
    return Math.round(totalPoints * (1 - i / (dayCount - 1)));
  });

  const points = {
    sprintId: activeSprint.id,
    name: activeSprint.name,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    totalPoints,
    ideal,
    actual,
  };
  return points;
}

interface Burndown {
  sprintId: string;
  name: string;
  startDate: string;
  endDate: string;
  totalPoints: number;
  ideal: number[];
  actual: number[];
}
