import { Router } from "express";
import {
  addSelfAsWatcher,
  getMyWatchStatus,
  listWatchers,
  removeSelfAsWatcher,
} from "../controllers/watcher.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.get(
  "/:workspaceId/issues/:issueRef/watchers",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listWatchers,
);
router.get(
  "/:workspaceId/issues/:issueRef/watchers/me",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  getMyWatchStatus,
);
router.post(
  "/:workspaceId/issues/:issueRef/watchers",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  addSelfAsWatcher,
);
router.delete(
  "/:workspaceId/issues/:issueRef/watchers",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  removeSelfAsWatcher,
);

export default router;
