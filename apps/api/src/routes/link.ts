import { Router } from "express";
import {
  createIssueLink,
  deleteIssueLink,
  listIssueLinks,
} from "../controllers/link.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.get(
  "/:workspaceId/issues/:issueRef/links",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listIssueLinks,
);
router.post(
  "/:workspaceId/issues/:issueRef/links",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  createIssueLink,
);
router.delete(
  "/:workspaceId/issues/:issueRef/links/:linkId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  deleteIssueLink,
);

export default router;