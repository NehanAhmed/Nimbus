import type { z } from "zod";
import {
  registerSchema,
  loginSchema,
  userResponseSchema,
} from "../schemas/auth.js";

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UserResponse = z.infer<typeof userResponseSchema>;
