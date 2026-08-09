import { Router } from "express";
import {
  register,
  login,
  logout,
  profile,
  refresh,
  updateProfile,
  changePassword,
  verifyEmail,
  forgotPassword,
  resetPassword,
  resendVerification,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import {
  authLimiter,
  emailLimiter,
  generalLimiter,
} from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/refresh", generalLimiter, refresh);
router.post("/logout", generalLimiter, logout);
router.post("/verify-email", authLimiter, verifyEmail);
router.post("/forgot-password", emailLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);
router.post("/resend-verification", emailLimiter, resendVerification);
router.get("/profile", generalLimiter, authMiddleware, profile);
router.patch("/profile", generalLimiter, authMiddleware, updateProfile);
router.post("/change-password", generalLimiter, authMiddleware, changePassword);

export default router;
