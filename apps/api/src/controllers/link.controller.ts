import { Request, Response } from "express";
import { and, eq, inArray, or } from "drizzle-orm";
import { db } from "../db/index.js";
import { issueLinks, issues } from "../db/schema.js";
import { createIssueLinkSchema } from "@nimbus/types/schemas/issue-link.js";
import type { IssueLinkType } from "@nimbus/types/constants.js";

/** The types actually stored in `issue_links` (never `blocked_by`). */
type StoredLinkType = "blocks" | "related" | "duplicates";
import {
  getWorkspaceIssue,
  getWorkspaceIssueByRef,
  isIssueBlocked,
} from "../helpers/issue.helper.js";
import { hasRole } from "../helpers/rbac.js";
import { isUniqueViolation } from "../helpers/db.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

/**
 * The max length (in hops) of the "blocks" chains the cycle guard walks. The
 * check is per-workspace BFS from the prospective target; hitting the depth
 * without finding a cycle means the link is safe to create.
 */
const MAX_BLOCK_CHAIN_DEPTH = 20;

/**
 * Maps the author-facing `blocked_by` into the canonical stored form. The API
 * never stores `blocked_by` — `issue A blocked_by B` becomes the row
 * `{ source: B, target: A, type: "blocks" }`, and that `blocks` row is what
 * drives the "blocked" flag on A.
 */
const normalizeLink = (
  sourceIssueId: string,
  targetIssueId: string,
  type: IssueLinkType,
): { sourceIssueId: string; targetIssueId: string; type: StoredLinkType } =>
  type === "blocked_by"
    ? { sourceIssueId: targetIssueId, targetIssueId: sourceIssueId, type: "blocks" }
    : { sourceIssueId, targetIssueId, type };

/**
 * Depth-limited BFS over the workspace's "blocks" graph, checking whether
 * `sourceId` already depends (transitively) on `targetId`. If so, a new
 * `source → target` blocks link would create a cycle.
 */
const blocksChainReaches = async (
  workspaceId: string,
  sourceId: string,
  targetId: string,
): Promise<boolean> => {
  let frontier = [targetId];
  const visited = new Set<string>([targetId]);

  for (let depth = 0; depth < MAX_BLOCK_CHAIN_DEPTH && frontier.length > 0; depth++) {
    const rows = await db
      .select({ targetIssueId: issueLinks.targetIssueId })
      .from(issueLinks)
      .where(
        and(
          eq(issueLinks.workspaceId, workspaceId),
          eq(issueLinks.type, "blocks"),
          inArray(issueLinks.sourceIssueId, frontier),
        ),
      );

    const next: string[] = [];
    for (const row of rows) {
      if (row.targetIssueId === sourceId) return true;
      if (!visited.has(row.targetIssueId)) {
        visited.add(row.targetIssueId);
        next.push(row.targetIssueId);
      }
    }
    frontier = next;
  }

  return false;
};

/** Fetches issue summaries for a set of ids, as a map keyed by id. */
const issueSummaries = async (workspaceId: string, issueIds: string[]) => {
  if (issueIds.length === 0) return new Map<string, typeof issues.$inferSelect>();
  const rows = await db
    .select({
      id: issues.id,
      number: issues.number,
      title: issues.title,
      status: issues.status,
      priority: issues.priority,
      type: issues.type,
    })
    .from(issues)
    .where(
      and(
        eq(issues.workspaceId, workspaceId),
        inArray(issues.id, issueIds),
      ),
    );
  return new Map(rows.map((row) => [row.id, row]));
};

/**
 * Lists an issue's links grouped by direction/semantics. `blockedBy` are the
 * issues that block this one (incoming `blocks` rows); `blocks` are the
 * issues this one blocks (outgoing `blocks` rows); `related`/`duplicates`
 * union both directions. Each entry carries the row's `linkId` so the client
 * can delete a specific link.
 */
export const listIssueLinks = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  const issue = await getWorkspaceIssueByRef(issueRef ?? "", workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const [outgoing, incoming] = await Promise.all([
    db
      .select()
      .from(issueLinks)
      .where(
        and(
          eq(issueLinks.workspaceId, workspaceId),
          eq(issueLinks.sourceIssueId, issue.id),
        ),
      ),
    db
      .select()
      .from(issueLinks)
      .where(
        and(
          eq(issueLinks.workspaceId, workspaceId),
          eq(issueLinks.targetIssueId, issue.id),
        ),
      ),
  ]);

  const otherIds = new Set<string>();
  for (const row of outgoing) otherIds.add(row.targetIssueId);
  for (const row of incoming) otherIds.add(row.sourceIssueId);
  const summaries = await issueSummaries(workspaceId, [...otherIds]);

  const entry = (
    link: typeof issueLinks.$inferSelect,
    otherIssueId: string,
  ) => ({
    linkId: link.id,
    createdAt: link.createdAt,
    createdById: link.createdById,
    issue: summaries.get(otherIssueId) ?? null,
  });

  const blockedBy = incoming
    .filter((row) => row.type === "blocks")
    .map((row) => entry(row, row.sourceIssueId));
  const blocks = outgoing
    .filter((row) => row.type === "blocks")
    .map((row) => entry(row, row.targetIssueId));
  const related = [
    ...outgoing
      .filter((row) => row.type === "related")
      .map((row) => entry(row, row.targetIssueId)),
    ...incoming
      .filter((row) => row.type === "related")
      .map((row) => entry(row, row.sourceIssueId)),
  ];
  const duplicates = [
    ...outgoing
      .filter((row) => row.type === "duplicates")
      .map((row) => entry(row, row.targetIssueId)),
    ...incoming
      .filter((row) => row.type === "duplicates")
      .map((row) => entry(row, row.sourceIssueId)),
  ];

  sendSuccess(
    res,
    { blockedBy, blocks, related, duplicates },
    "Issue links retrieved successfully",
  );
};

/**
 * Creates a link from the issue identified by `:issueRef` to another
 * workspace issue. Self-links are rejected, `blocked_by` is normalized to a
 * reversed `blocks` row, duplicates are 409, and a `blocks` link that would
 * introduce a cycle is rejected.
 */
export const createIssueLink = async (req: Request, res: Response) => {
  const parsed = createIssueLinkSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { targetIssueId, type } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  const issue = await getWorkspaceIssueByRef(issueRef ?? "", workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  if (issue.id === targetIssueId) {
    sendError(res, "An issue cannot be linked to itself", 400, {});
    return;
  }

  const target = await getWorkspaceIssue(targetIssueId, workspaceId);
  if (!target) {
    sendError(res, "Target issue not found in this workspace", 400, {});
    return;
  }

  const { sourceIssueId, targetIssueId: normalizedTarget, type: storedType } =
    normalizeLink(issue.id, targetIssueId, type);

  if (
    storedType === "blocks" &&
    (await blocksChainReaches(workspaceId, sourceIssueId, normalizedTarget))
  ) {
    sendError(
      res,
      "This link would create a dependency cycle",
      409,
      {},
    );
    return;
  }

  let link: typeof issueLinks.$inferSelect | undefined;
  try {
    [link] = await db
      .insert(issueLinks)
      .values({
        workspaceId,
        sourceIssueId,
        targetIssueId: normalizedTarget,
        type: storedType,
        createdById: req.user!.id,
      })
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, "This link already exists", 409, {});
      return;
    }
    throw error;
  }

  if (!link) {
    sendError(res, "Failed to create issue link", 500, {});
    return;
  }

  const summaries = await issueSummaries(workspaceId, [
    link.sourceIssueId,
    link.targetIssueId,
  ]);

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.link.added",
      data: {
        link: {
          id: link.id,
          workspaceId: link.workspaceId,
          sourceIssueId: link.sourceIssueId,
          targetIssueId: link.targetIssueId,
          type: link.type,
          createdById: link.createdById,
          createdAt: link.createdAt,
        },
        issues: {
          source: summaries.get(link.sourceIssueId) ?? null,
          target: summaries.get(link.targetIssueId) ?? null,
        },
      },
    },
  });

  sendSuccess(res, link, "Issue link created successfully", 201);
};

/**
 * Removes a link. Only the link's creator or a workspace admin may remove it.
 * Deleting a `blocks` row publishes an `issue.unblocked` event for the target
 * (the issue that was being blocked), carrying its recomputed blocked state.
 */
export const deleteIssueLink = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;
  const linkId = uuidParam(req.params.linkId);

  if (!linkId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const issue = await getWorkspaceIssueByRef(issueRef ?? "", workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const [link] = await db
    .select()
    .from(issueLinks)
    .where(
      and(
        eq(issueLinks.id, linkId),
        eq(issueLinks.workspaceId, workspaceId),
        or(
          eq(issueLinks.sourceIssueId, issue.id),
          eq(issueLinks.targetIssueId, issue.id),
        ),
      ),
    );

  if (!link) {
    sendError(res, "Issue link not found", 404, {});
    return;
  }

  const isCreator = link.createdById === req.user!.id;
  if (!isCreator && !hasRole(req.membership!.role, "admin")) {
    sendError(res, "You do not have permission to remove this link", 403, {});
    return;
  }

  const [deleted] = await db
    .delete(issueLinks)
    .where(eq(issueLinks.id, linkId))
    .returning();

  if (!deleted) {
    sendError(res, "Issue link not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.link.removed",
      data: {
        linkId: deleted.id,
        workspaceId: deleted.workspaceId,
        sourceIssueId: deleted.sourceIssueId,
        targetIssueId: deleted.targetIssueId,
        type: deleted.type,
      },
    },
  });

  if (deleted.type === "blocks") {
    const [blockedRow] = await db
      .select({ blocked: isIssueBlocked(deleted.targetIssueId) })
      .from(issues)
      .where(eq(issues.id, deleted.targetIssueId));

    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.unblocked",
        data: {
          workspaceId,
          issueId: deleted.targetIssueId,
          blocked: blockedRow?.blocked ?? false,
        },
      },
    });
  }

  sendSuccess(res, deleted, "Issue link removed successfully", 200);
};