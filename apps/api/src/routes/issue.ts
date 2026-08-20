import { Router } from "express";
import {
  createIssue,
  deleteIssue,
  getIssue,
  listIssues,
  reorderIssues,
  updateIssue,
} from "../controllers/issue.controller.js";
import { bulkUpdateIssues } from "../controllers/bulk.controller.js";
import { listIssueActivity } from "../controllers/activity.controller.js";
import { exportIssues } from "../controllers/export.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.post(
  "/:workspaceId/issues",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  createIssue,
);
router.get(
  "/:workspaceId/issues",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listIssues,
);
// MUST be registered before `/:workspaceId/issues/:issueRef` — Express matches
// in registration order, and `reorder` / `bulk` / `export` would otherwise be
// swallowed by the parameterized route.
router.get(
  "/:workspaceId/issues/export/:format",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  exportIssues,
);
router.patch(
  "/:workspaceId/issues/reorder",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  reorderIssues,
);
router.patch(
  "/:workspaceId/issues/bulk",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  bulkUpdateIssues,
);
router.get(
  "/:workspaceId/issues/:issueRef/activity",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listIssueActivity,
);
router.get(
  "/:workspaceId/issues/:issueRef",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  getIssue,
);
router.patch(
  "/:workspaceId/issues/:issueRef",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  updateIssue,
);
router.delete(
  "/:workspaceId/issues/:issueRef",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  deleteIssue,
);

export default router;
