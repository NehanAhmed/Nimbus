import { Router } from 'express';
import { createWorkspace, deleteWorkspace, generateWorkspaceInvite, getWorkspace, joinWorkspace, listMyWorkspaces, listWorkspaceInvites, listWorkspaceMembers, removeWorkspaceMember, revokeWorkspaceInvite, updateMemberRole, updateWorkspaceName } from '../controllers/workspace.controller.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireWorkspaceRole } from '../middleware/workspace.js';
import { workspaceLimiter } from '../middleware/rate-limiter.js';

const router: ReturnType<typeof Router> = Router();

router.get("/", workspaceLimiter, authMiddleware, listMyWorkspaces);
router.post("/", workspaceLimiter, authMiddleware, createWorkspace);
router.post("/join", workspaceLimiter, authMiddleware, joinWorkspace);
router.get("/:workspaceId", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), getWorkspace);
router.put("/:workspaceId", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), updateWorkspaceName);
router.delete("/:workspaceId", workspaceLimiter, authMiddleware, requireWorkspaceRole("owner"), deleteWorkspace);
router.get("/:workspaceId/members", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), listWorkspaceMembers);
router.patch("/:workspaceId/members/:userId/role", workspaceLimiter, authMiddleware, requireWorkspaceRole("admin"), updateMemberRole);
router.delete("/:workspaceId/members/:userId", workspaceLimiter, authMiddleware, requireWorkspaceRole("admin"), removeWorkspaceMember);
router.get("/:workspaceId/invites", workspaceLimiter, authMiddleware, requireWorkspaceRole("admin"), listWorkspaceInvites);
router.post("/:workspaceId/invite", workspaceLimiter, authMiddleware, requireWorkspaceRole("admin"), generateWorkspaceInvite);
router.delete("/:workspaceId/invites/:inviteId", workspaceLimiter, authMiddleware, requireWorkspaceRole("admin"), revokeWorkspaceInvite);

export default router;