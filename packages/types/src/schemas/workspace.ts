import { z } from "zod";

export const workspaceSchema = z.object({
    name:z.string().min(2, "Name is required").max(40, "Name must be at most 40 characters"),
});

export const generateWorkspaceInviteSchema = z.object({
    workspaceId: z.string().uuid("Invalid workspace ID"),
    role: z.enum(["admin", "member"]),
    expiresAt: z.string().refine((date) => !isNaN(Date.parse(date)), "Invalid date format"),
    createdById: z.string().uuid("Invalid user ID"),
});