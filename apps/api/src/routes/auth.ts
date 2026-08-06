import { Router } from "express";
import {
  register,
  login,
  logout,
  profile,
  refresh,
  updateProfile,
  changePassword,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { authLimiter, generalLimiter } from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/refresh", generalLimiter, refresh);
router.post("/logout", generalLimiter, logout);
router.get("/profile", generalLimiter, authMiddleware, profile);
router.patch("/profile", generalLimiter, authMiddleware, updateProfile);
router.post("/change-password", generalLimiter, authMiddleware, changePassword);

export default router;
