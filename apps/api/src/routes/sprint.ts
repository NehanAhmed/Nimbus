import { Router } from "express";
import {
  addIssuesToSprint,
  createSprint,
  deleteSprint,
  listSprints,
  removeIssuesFromSprint,
  updateSprint,
} from "../controllers/sprint.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.get(
  "/:workspaceId/sprints",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listSprints,
);
router.post(
  "/:workspaceId/sprints",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  createSprint,
);
router.patch(
  "/:workspaceId/sprints/:sprintId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  updateSprint,
);
router.delete(
  "/:workspaceId/sprints/:sprintId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  deleteSprint,
);
// `/:sprintId/issues` never collides with `/:sprintId` — distinct segment
// counts — but stays registered after the plain param route for clarity.
router.post(
  "/:workspaceId/sprints/:sprintId/issues",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  addIssuesToSprint,
);
router.delete(
  "/:workspaceId/sprints/:sprintId/issues",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  removeIssuesFromSprint,
);

export default router;
