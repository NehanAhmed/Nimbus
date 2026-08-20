import { Request, Response } from "express";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../db/index.js";
import {
  issueLabels,
  issues,
  labels,
  workspaces,
  usersTable,
} from "../db/schema.js";
import { issueQuerySchema } from "@nimbus/types/schemas/issue.js";
import { ISSUE_STATUSES } from "@nimbus/types/constants.js";
import { sendError } from "../helpers/api.helper.js";
import { validateWorkspaceLabels } from "../helpers/label.helper.js";
import { buildIssueFilters } from "../helpers/issue.helper.js";
import {
  ExportFormat,
  ExportRow,
  toCsv,
  toJson,
  toMarkdown,
} from "../helpers/export.helper.js";

/** Hard cap so a query can never stream the whole table into memory. */
const EXPORT_MAX_ROWS = 10_000;

const MIME_BY_FORMAT: Record<ExportFormat, string> = {
  csv: "text/csv; charset=utf-8",
  json: "application/json; charset=utf-8",
  markdown: "text/markdown; charset=utf-8",
};

const EXT_BY_FORMAT: Record<ExportFormat, string> = {
  csv: "csv",
  json: "json",
  markdown: "md",
};

/**
 * `GET /:workspaceId/issues/export/:format` — downloads every issue matching
 * the same filters as `GET /:workspaceId/issues` as CSV, JSON, or Markdown.
 * The response is a raw attachment, not the `ApiResponse` envelope.
 */
export const exportIssues = async (req: Request, res: Response) => {
  const format = req.params.format as ExportFormat;
  if (!(format in MIME_BY_FORMAT)) {
    sendError(
      res,
      "Invalid export format — must be one of csv, json, markdown",
      400,
      {},
    );
    return;
  }

  const parsed = issueQuerySchema
    .omit({ limit: true, offset: true })
    .safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const workspaceId = req.membership!.workspaceId;

  if (parsed.data.labelId) {
    const labelExists = await validateWorkspaceLabels(workspaceId, [
      parsed.data.labelId,
    ]);
    if (!labelExists) {
      sendError(res, "Label not found in this workspace", 400, {});
      return;
    }
  }

  const filters = buildIssueFilters(workspaceId, parsed.data);

  const countRows = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(issues)
    .where(and(...filters));
  const total = countRows[0]?.total ?? 0;

  if (total > EXPORT_MAX_ROWS) {
    sendError(
      res,
      `Too many issues to export (${total} exceeds the ${EXPORT_MAX_ROWS} cap) — narrow the filters`,
      400,
      {},
    );
    return;
  }

  const assignee = alias(usersTable, "assignee");
  const rows = await db
    .select({
      id: issues.id,
      number: issues.number,
      title: issues.title,
      status: issues.status,
      priority: issues.priority,
      type: issues.type,
      estimate: issues.estimate,
      completedAt: issues.completedAt,
      startDate: issues.startDate,
      dueDate: issues.dueDate,
      createdAt: issues.createdAt,
      updatedAt: issues.updatedAt,
      assigneeName: assignee.name,
    })
    .from(issues)
    .leftJoin(assignee, eq(issues.assigneeId, assignee.id))
    .where(and(...filters))
    .orderBy(
      sql`CASE ${issues.status} ${sql.join(
        ISSUE_STATUSES.map(
          (status, index) => sql`WHEN ${status} THEN ${index}`,
        ),
        sql` `,
      )} END`,
      desc(issues.createdAt),
    );

  const labelsByIssue = new Map<string, string[]>();
  if (rows.length > 0) {
    const labelRows = await db
      .select({
        issueId: issueLabels.issueId,
        name: labels.name,
      })
      .from(issueLabels)
      .innerJoin(labels, eq(issueLabels.labelId, labels.id))
      .where(inArray(issueLabels.issueId, rows.map((row) => row.id)));

    for (const row of labelRows) {
      const current = labelsByIssue.get(row.issueId) ?? [];
      labelsByIssue.set(row.issueId, [...current, row.name]);
    }
  }

  const exportRows: ExportRow[] = rows.map((issue) => ({
    key: `NB-${issue.number}`,
    title: issue.title,
    status: issue.status,
    priority: issue.priority,
    type: issue.type,
    estimate: issue.estimate,
    assignee: issue.assigneeName ?? "",
    labels: (labelsByIssue.get(issue.id) ?? []).sort().join(", "),
    startDate: issue.startDate?.toISOString() ?? null,
    dueDate: issue.dueDate?.toISOString() ?? null,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
    completedAt: issue.completedAt?.toISOString() ?? null,
  }));

  const body =
    format === "csv"
      ? toCsv(exportRows)
      : format === "json"
        ? toJson(exportRows)
        : toMarkdown(exportRows);

const workspaceSlug = await getWorkspaceSlug(workspaceId);
  const date = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", MIME_BY_FORMAT[format]);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="nimbus-${workspaceSlug}-issues-${date}.${EXT_BY_FORMAT[format]}"`,
  );
  res.send(body);
}

/** Resolves a workspace's URL slug for the attachment filename. */
async function getWorkspaceSlug(workspaceId: string): Promise<string> {
  const [workspace] = await db
    .select({ slug: workspaces.slug })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId));
  return workspace?.slug ?? workspaceId;
}