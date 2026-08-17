import { Request, Response } from "express";
import { asc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { issueWatchers, usersTable } from "../db/schema.js";
import { getWorkspaceIssueByRef } from "../helpers/issue.helper.js";
import { parseIssueRef } from "../helpers/params.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import {
  addWatcher,
  isWatching,
  removeWatcher,
} from "../helpers/notification.helper.js";

/**
 * Watcher endpoints on an issue. Watching is what opts a member into
 * `commented`/`status_changed` notifications; creators, assignees, commenters,
 * and @-mentioned members are auto-watched, and anyone can watch manually.
 */

/** `GET .../issues/:issueRef/watchers` — member names currently watching. */
export const listWatchers = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef || !parseIssueRef(issueRef)) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const issue = await getWorkspaceIssueByRef(issueRef, workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const rows = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(issueWatchers)
    .innerJoin(usersTable, eq(issueWatchers.userId, usersTable.id))
    .where(eq(issueWatchers.issueId, issue.id))
    .orderBy(asc(usersTable.name));

  const watching = await isWatching(issue.id, req.user!.id);

  sendSuccess(
    res,
    { items: rows, watching },
    "Watchers retrieved successfully",
  );
};

/** `POST .../issues/:issueRef/watchers` — adds the current member as a watcher. */
export const addSelfAsWatcher = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef || !parseIssueRef(issueRef)) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const issue = await getWorkspaceIssueByRef(issueRef, workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  await addWatcher(issue.id, req.user!.id);
  sendSuccess(res, { watching: true }, "Now watching this issue", 200);
};

/** `DELETE .../issues/:issueRef/watchers` — removes the current member. */
export const removeSelfAsWatcher = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef || !parseIssueRef(issueRef)) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const issue = await getWorkspaceIssueByRef(issueRef, workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  await removeWatcher(issue.id, req.user!.id);
  sendSuccess(res, { watching: false }, "No longer watching this issue", 200);
};

/** `GET .../issues/:issueRef/watchers/me` — whether the current member watches. */
export const getMyWatchStatus = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef || !parseIssueRef(issueRef)) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const issue = await getWorkspaceIssueByRef(issueRef, workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const watching = await isWatching(issue.id, req.user!.id);
  sendSuccess(res, { watching }, "Watch status retrieved successfully", 200);
};
