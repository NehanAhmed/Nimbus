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
  uploadAvatar,
  removeAvatar,
  acceptInvite,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import {
  authLimiter,
  emailLimiter,
  generalLimiter,
  uploadLimiter,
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
// Completes an email invite for a provisioned account (sets password, joins
// the workspace). Public by design — the invitee is not signed in yet. Bcrypt
// invite-token comparison makes it auth-adjacent, hence the strict auth limiter.
router.post("/accept-invite", authLimiter, acceptInvite);
router.get("/profile", generalLimiter, authMiddleware, profile);
router.patch("/profile", generalLimiter, authMiddleware, updateProfile);
router.post("/change-password", generalLimiter, authMiddleware, changePassword);
router.post("/me/avatar", uploadLimiter, authMiddleware, uploadAvatar);
router.delete("/me/avatar", uploadLimiter, authMiddleware, removeAvatar);

export default router;
