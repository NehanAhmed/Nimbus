import { Router } from "express";
import { getWorkspaceAnalytics } from "../controllers/analytics.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import { workspaceReadLimiter } from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

// Read-only aggregate endpoint — any member may view analytics.
router.get(
  "/:workspaceId/analytics",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  getWorkspaceAnalytics,
);

export default router;
