import { z } from "zod";

export const workspaceSchema = z.object({
    name:z.string().min(2, "Name is required").max(40, "Name must be at most 40 characters"),
});

export const generateWorkspaceInviteSchema = z.object({
    role: z.enum(["admin", "member"]),
    expiresAt: z.string().refine((date) => !isNaN(Date.parse(date)), "Invalid date format"),
});

export const joinWorkspaceSchema = z.object({
    inviteId: z.string().uuid("Invalid invite ID"),
    token: z.string().min(1, "Invite code is required"),
});

export const updateMemberRoleSchema = z.object({
    role: z.enum(["admin", "member"]),
});