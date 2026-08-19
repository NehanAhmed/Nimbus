import { Router } from "express";
import {
  applyTemplate,
  createTemplate,
  deleteTemplate,
  listTemplates,
  updateTemplate,
} from "../controllers/template.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

// Reads: any member may list templates (applying one is a member action too).
router.get(
  "/:workspaceId/templates",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listTemplates,
);
router.post(
  "/:workspaceId/templates/:templateId/apply",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  applyTemplate,
);

// Writes: templates are workspace content, so only admins create/edit/delete.
router.post(
  "/:workspaceId/templates",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  createTemplate,
);
router.patch(
  "/:workspaceId/templates/:templateId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  updateTemplate,
);
router.delete(
  "/:workspaceId/templates/:templateId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  deleteTemplate,
);

export default router;