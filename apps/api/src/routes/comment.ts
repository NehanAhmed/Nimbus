import { Router } from "express";
import {
  createComment,
  deleteComment,
  listComments,
  updateComment,
} from "../controllers/comment.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.get(
  "/:workspaceId/issues/:issueRef/comments",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listComments,
);
router.post(
  "/:workspaceId/issues/:issueRef/comments",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  createComment,
);
router.patch(
  "/:workspaceId/issues/:issueRef/comments/:commentId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  updateComment,
);
router.delete(
  "/:workspaceId/issues/:issueRef/comments/:commentId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  deleteComment,
);

export default router;
