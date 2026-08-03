import { Router } from "express";
import {
  createIssue,
  deleteIssue,
  getIssue,
  listIssues,
  updateIssue,
} from "../controllers/issue.controller.js";
import { listIssueActivity } from "../controllers/activity.controller.js";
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
router.get(
  "/:workspaceId/issues/:issueId/activity",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listIssueActivity,
);
router.get(
  "/:workspaceId/issues/:issueId",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  getIssue,
);
router.patch(
  "/:workspaceId/issues/:issueId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  updateIssue,
);
router.delete(
  "/:workspaceId/issues/:issueId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  deleteIssue,
);

export default router;
