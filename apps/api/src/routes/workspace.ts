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
import { listWorkspaceAudit } from "../controllers/audit.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { requireWorkspaceRole } from "../middleware/workspace.js";
import {
  emailLimiter,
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
router.get(
  "/:workspaceId/audit",
  workspaceReadLimiter,
  authMiddleware,
  requireWorkspaceRole("admin"),
  listWorkspaceAudit,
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
// Email invites are rate-limited twice: the workspace write limiter bounds
// admin actions, and the email limiter (3/min) keeps one admin from spamming
// the mail provider through the invite endpoint.
router.post(
  "/:workspaceId/invite",
  workspaceWriteLimiter,
  emailLimiter,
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
