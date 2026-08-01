import { Router } from "express";
import {
  createLabel,
  deleteLabel,
  getLabel,
  listLabels,
  updateLabel,
} from "../controllers/label.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.post(
  "/:workspaceId/labels",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  createLabel,
);
router.get(
  "/:workspaceId/labels",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listLabels,
);
router.get(
  "/:workspaceId/labels/:labelId",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  getLabel,
);
router.patch(
  "/:workspaceId/labels/:labelId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  updateLabel,
);
router.delete(
  "/:workspaceId/labels/:labelId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  deleteLabel,
);

export default router;
