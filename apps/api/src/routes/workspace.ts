import { Router } from 'express';
import { createWorkspace, generateWorkspaceInvite, joinWorkspace, listMyWorkspaces, updateWorkspaceName } from '../controllers/workspace.controller.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireWorkspaceMember } from '../middleware/workspace.js';
import { workspaceLimiter } from '../middleware/rate-limiter.js';

const router: ReturnType<typeof Router> = Router();

router.get("/", workspaceLimiter, authMiddleware, listMyWorkspaces);
router.post("/", workspaceLimiter, authMiddleware, createWorkspace);
router.post("/join", workspaceLimiter, authMiddleware, joinWorkspace);
router.put("/:workspaceId", workspaceLimiter, authMiddleware, requireWorkspaceMember(), updateWorkspaceName);
router.post("/:workspaceId/invite", workspaceLimiter, authMiddleware, requireWorkspaceMember(["owner", "admin"]), generateWorkspaceInvite);

export default router;