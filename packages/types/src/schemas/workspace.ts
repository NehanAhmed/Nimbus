import { z } from "zod";
import { emailSchema, passwordSchema } from "./auth.js";

export const workspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name is required")
    .max(40, "Name must be at most 40 characters"),
});

// Cap invite lifetime at 30 days so a leaked token cannot stay valid forever.
const MAX_INVITE_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export const generateWorkspaceInviteSchema = z.object({
  role: z.enum(["admin", "member"]),
  expiresAt: z.string().refine((date) => {
    const parsed = Date.parse(date);
    return (
      !isNaN(parsed) &&
      parsed > Date.now() &&
      parsed <= Date.now() + MAX_INVITE_LIFETIME_MS
    );
  }, "Expiry date must be in the future and within 30 days"),
  // When set, the invite is emailed to this address (and, if no account exists
  // for it, an unverified account is provisioned). When absent, the invite is
  // a plain shareable link whose token is returned exactly once.
  email: emailSchema.optional(),
});

export const joinWorkspaceSchema = z.object({
  inviteId: z.string().uuid("Invalid invite ID"),
  token: z.string().min(1, "Invite code is required"),
});

/**
 * Completes an email invite for a provisioned (passwordless, unverified)
 * account: sets the password, verifies the email, and joins the workspace in
 * one request. Only reachable via the invite email link (`/accept-invite`).
 */
export const acceptInviteSchema = z.object({
  inviteId: z.string().uuid("Invalid invite ID"),
  token: z.string().min(1, "Invite code is required"),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  password: passwordSchema,
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["admin", "member"]),
});
