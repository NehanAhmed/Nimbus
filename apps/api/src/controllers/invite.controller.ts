import { Request, Response } from "express";
import { db } from "../db/index.js";
import { usersTable, workspaceInvites } from "../db/schema.js";
import { generateWorkspaceInviteSchema } from "@nimbus/types/schemas/workspace.js";
import { and, eq } from "drizzle-orm";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";
import bcrypt from "bcrypt";
import { BCRYPT_SALT_ROUNDS } from "@nimbus/types/constants.js";
import crypto from "node:crypto";

export const generateWorkspaceInvite = async (req: Request, res: Response) => {
  const parsed = generateWorkspaceInviteSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { role, expiresAt } = parsed.data;
  const createdById = req.user!.id;
  const workspaceId = req.membership!.workspaceId;

  // Only the owner may mint admin-role invites; otherwise an admin could
  // grant admin privileges and bypass the owner-only rule in
  // updateMemberRole.
  if (role === "admin" && req.membership!.role !== "owner") {
    sendError(
      res,
      "Only the workspace owner can create admin invites",
      403,
      {},
    );
    return;
  }

  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(16)))
    .toString("base64url")
    .replace(/=+$/, "");
  const tokenHash = await bcrypt.hash(token, BCRYPT_SALT_ROUNDS);

  const [invite] = await db
    .insert(workspaceInvites)
    .values({
      workspaceId,
      tokenHash,
      role,
      expiresAt: new Date(expiresAt),
      createdById,
    })
    .returning();

  if (!invite) {
    sendError(res, "Failed to generate invite", 500, {});
    return;
  }

  sendSuccess(
    res,
    { inviteId: invite.id, token },
    "Invite generated successfully",
    201,
  );
};

export const listWorkspaceInvites = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const invites = await db
    .select({
      id: workspaceInvites.id,
      role: workspaceInvites.role,
      expiresAt: workspaceInvites.expiresAt,
      createdAt: workspaceInvites.createdAt,
      createdBy: {
        id: usersTable.id,
        name: usersTable.name,
        email: usersTable.email,
      },
    })
    .from(workspaceInvites)
    .innerJoin(usersTable, eq(workspaceInvites.createdById, usersTable.id))
    .where(eq(workspaceInvites.workspaceId, workspaceId));

  sendSuccess(res, invites, "Invites retrieved successfully");
};

export const revokeWorkspaceInvite = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const inviteId = uuidParam(req.params.inviteId);

  if (!inviteId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const [deleted] = await db
    .delete(workspaceInvites)
    .where(
      and(
        eq(workspaceInvites.id, inviteId),
        eq(workspaceInvites.workspaceId, workspaceId),
      ),
    )
    .returning();

  if (!deleted) {
    sendError(res, "Invite not found", 404, {});
    return;
  }

  sendSuccess(res, deleted, "Invite revoked successfully", 200);
};
