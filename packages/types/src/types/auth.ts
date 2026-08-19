import type { z } from "zod";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  resendVerificationSchema,
  userResponseSchema,
  avatarUploadSchema,
} from "../schemas/auth.js";
import { acceptInviteSchema } from "../schemas/workspace.js";

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
export type UserResponse = z.infer<typeof userResponseSchema>;
export type AvatarUploadInput = z.infer<typeof avatarUploadSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
