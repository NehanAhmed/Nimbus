import { Router } from 'express';
import { createWorkspace, updateWorkspaceName } from '../controllers/workspace.controller.js';
import { authMiddleware } from '../middleware/auth.js';
import { workspaceLimiter } from '../middleware/rate-limiter.js';

const router: ReturnType<typeof Router> = Router();

router.post("/", workspaceLimiter, authMiddleware, createWorkspace);
router.put("/:workspaceId", workspaceLimiter, authMiddleware, updateWorkspaceName);
export default router;