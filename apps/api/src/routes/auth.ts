import { Router } from "express";
import {
  register,
  login,
  logout,
  profile,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rate-limiter.js";

const router: ReturnType<typeof Router> = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/profile", authMiddleware, profile);

export default router;
