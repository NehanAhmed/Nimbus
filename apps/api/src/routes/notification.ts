import { Router } from "express";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../controllers/notification.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { workspaceReadLimiter, workspaceWriteLimiter } from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.get("/", workspaceReadLimiter, authMiddleware, listNotifications);
router.patch(
  "/read-all",
  workspaceWriteLimiter,
  authMiddleware,
  markAllNotificationsRead,
);
router.patch(
  "/:notificationId/read",
  workspaceWriteLimiter,
  authMiddleware,
  markNotificationRead,
);

export default router;
