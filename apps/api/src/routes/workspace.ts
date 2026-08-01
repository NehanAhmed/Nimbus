import { Router } from "express";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspace,
  joinWorkspace,
  listMyWorkspaces,
  updateWorkspaceName,
} from "../controllers/workspace.controller.js";
import {
  listWorkspaceMembers,
  removeWorkspaceMember,
  updateMemberRole,
} from "../controllers/member.controller.js";
import {
  generateWorkspaceInvite,
  listWorkspaceInvites,
  revokeWorkspaceInvite,
} from "../controllers/invite.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  workspaceReadLimiter,
  workspaceWriteLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.get("/", workspaceReadLimiter, authMiddleware, listMyWorkspaces);
router.post("/", workspaceWriteLimiter, authMiddleware, createWorkspace);
router.post("/join", workspaceWriteLimiter, authMiddleware, joinWorkspace);
router.get(
  "/:workspaceId",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  getWorkspace,
);
router.put(
  "/:workspaceId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  updateWorkspaceName,
);
router.delete(
  "/:workspaceId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("owner"),
  deleteWorkspace,
);
router.get(
  "/:workspaceId/members",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("member"),
  listWorkspaceMembers,
);
router.patch(
  "/:workspaceId/members/:userId/role",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  updateMemberRole,
);
router.delete(
  "/:workspaceId/members/:userId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  removeWorkspaceMember,
);
router.get(
  "/:workspaceId/invites",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  listWorkspaceInvites,
);
router.post(
  "/:workspaceId/invite",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  generateWorkspaceInvite,
);
router.delete(
  "/:workspaceId/invites/:inviteId",
  workspaceWriteLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  revokeWorkspaceInvite,
);

export default router;
