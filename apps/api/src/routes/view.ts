import { Router } from "express";
import {
  createView,
  deleteView,
  listViews,
  updateView,
} from "../controllers/view.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

// Any member may list views (own + shared) and create their own.
router.get(
  "/:workspaceId/views",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listViews,
);
router.post(
  "/:workspaceId/views",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  createView,
);

// Update/delete: the controller enforces owner-or-admin-for-shared.
router.patch(
  "/:workspaceId/views/:viewId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  updateView,
);
router.delete(
  "/:workspaceId/views/:viewId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  deleteView,
);

export default router;