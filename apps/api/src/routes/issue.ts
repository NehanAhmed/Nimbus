import { Router } from 'express';
import { createIssue, deleteIssue, getIssue, listIssues, updateIssue } from '../controllers/issue.controller.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireWorkspaceRole } from '../middleware/workspace.js';
import { workspaceLimiter } from '../middleware/rate-limiter.js';

const router: ReturnType<typeof Router> = Router();

router.post("/:workspaceId/issues", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), createIssue);
router.get("/:workspaceId/issues", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), listIssues);
router.get("/:workspaceId/issues/:issueId", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), getIssue);
router.patch("/:workspaceId/issues/:issueId", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), updateIssue);
router.delete("/:workspaceId/issues/:issueId", workspaceLimiter, authMiddleware, requireWorkspaceRole("member"), deleteIssue);

export default router;
