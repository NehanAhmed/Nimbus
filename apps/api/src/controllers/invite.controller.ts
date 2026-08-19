import { Request, Response } from "express";
import { db } from "../db/index.js";
import { usersTable, workspaces, workspaceInvites } from "../db/schema.js";
import { generateWorkspaceInviteSchema } from "@nimbus/types/schemas/workspace.js";
import { and, eq } from "drizzle-orm";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { logWorkspaceAudit } from "../helpers/audit.helper.js";
import { uuidParam } from "../helpers/params.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { isUniqueViolation } from "../helpers/db.js";
import { sendWorkspaceInviteEmail } from "../services/email.service.js";
import { INVITE_PENDING_PASSWORD_HASH } from "../utils/password.js";
import bcrypt from "bcrypt";
import { BCRYPT_SALT_ROUNDS } from "@nimbus/types/constants.js";
import crypto from "node:crypto";

// Longest derive-loop length before giving up on a unique name. Realistically
// a handful of collisions; this is just a hard stop.
const MAX_NAME_COLLISIONS = 50;

/**
 * Derives a display name from the invitee's email local part, e.g.
 * "jane.doe@acme.com" → "Jane Doe". Falls back to a generic label for
 * addresses whose local part is empty or punctuation-only.
 */
function deriveInviteeName(email: string): string {
  const local = email.split("@")[0] ?? "";
  const cleaned = local
    .replace(/[^a-zA-Z0-9._-]/g, " ")
    .replace(/[._-]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 100);
  return cleaned || "Nimbus Member";
}

/**
 * Finds a free `users.name` for a provisioned account. `users.name` is
 * globally unique, so a "-2", "-3"… suffix is appended on collision.
 */
async function findFreeName(base: string): Promise<string> {
  for (let attempt = 0; attempt < MAX_NAME_COLLISIONS; attempt++) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const [existing] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.name, candidate));
    if (!existing) return candidate;
  }
  throw new Error("Could not derive a unique name for the invited user");
}

/**
 * Looks up (or provisions) the account for an email invite. Returns whether
 * the invitee still needs to set a password via the accept-invite flow.
 * Existing registered accounts join through the plain join flow instead.
 */
async function resolveInvitee(
  email: string,
): Promise<{ userId: string; needsAccount: boolean }> {
  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email));

  if (existing) {
    // A provisioned-but-unaccepted account can accept this new invite too.
    return {
      userId: existing.id,
      needsAccount: existing.passwordHash === INVITE_PENDING_PASSWORD_HASH,
    };
  }

  // No account yet: provision a passwordless, unverified one. The accept
  // flow (invite email link) sets the password and verifies the email.
  const name = await findFreeName(deriveInviteeName(email));
  try {
    const [user] = await db
      .insert(usersTable)
      .values({
        email,
        name,
        passwordHash: INVITE_PENDING_PASSWORD_HASH,
        emailVerified: false,
      })
      .returning({ id: usersTable.id });
    if (!user) {
      throw new Error("Failed to provision invited user");
    }
    return { userId: user.id, needsAccount: true };
  } catch (error) {
    // Concurrent invites to the same fresh address: someone else already
    // provisioned the account. Fall through to the existing-user path.
    if (!isUniqueViolation(error)) throw error;
    const [raced] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email));
    if (!raced) throw error;
    return {
      userId: raced.id,
      needsAccount: raced.passwordHash === INVITE_PENDING_PASSWORD_HASH,
    };
  }
}

export const generateWorkspaceInvite = async (req: Request, res: Response) => {
  const parsed = generateWorkspaceInviteSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { role, expiresAt, email } = parsed.data;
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

  let inviteeId: string | undefined;
  let needsAccount = false;

  if (email) {
    const invitee = await resolveInvitee(email);
    inviteeId = invitee.userId;
    needsAccount = invitee.needsAccount;

    if (!needsAccount) {
      const existingMember = await getWorkspaceMembership(
        inviteeId,
        workspaceId,
      );
      if (existingMember) {
        sendError(
          res,
          "This person is already a member of the workspace",
          409,
          { email },
        );
        return;
      }
    }
  }

  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(16)))
    .toString("base64url")
    .replace(/=+$/, "");
  const tokenHash = await bcrypt.hash(token, BCRYPT_SALT_ROUNDS);

  let invite;
  try {
    [invite] = await db
      .insert(workspaceInvites)
      .values({
        workspaceId,
        tokenHash,
        role,
        expiresAt: new Date(expiresAt),
        createdById,
        ...(email ? { email, inviteeId } : {}),
      })
      .returning();
  } catch (error) {
    // The invite is the only row that must persist; if it fails and we just
    // provisioned the user, delete it so no orphan account lingers.
    if (email && inviteeId && needsAccount) {
      await db.delete(usersTable).where(eq(usersTable.id, inviteeId));
    }
    throw error;
  }

  if (!invite) {
    sendError(res, "Failed to generate invite", 500, {});
    return;
  }

  // Email invites never return the token in the API response — it is only
  // carried in the email link. A delivery failure must not fail the request
  // (the invite row exists; the admin can revoke and re-invite).
  if (email) {
    const [[workspace], [inviter]] = await Promise.all([
      db
        .select({ name: workspaces.name })
        .from(workspaces)
        .where(eq(workspaces.id, workspaceId)),
      db
        .select({ name: usersTable.name })
        .from(usersTable)
        .where(eq(usersTable.id, createdById)),
    ]);
    await sendWorkspaceInviteEmail({
      to: email,
      inviteId: invite.id,
      token,
      workspaceName: workspace?.name ?? "Nimbus workspace",
      inviterName: inviter?.name ?? "A workspace admin",
      needsAccount,
    });
  }

  await logWorkspaceAudit({
    workspaceId,
    actorId: createdById,
    action: "invite_created",
    meta: {
      inviteId: invite.id,
      role,
      expiresAt: invite.expiresAt.toISOString(),
      ...(email ? { email } : {}),
    },
  });

  // For email invites the token lives only in the email, so it is omitted
  // from the response; the client shows an "invite sent" state instead of a
  // copyable link.
  sendSuccess(
    res,
    email
      ? { inviteId: invite.id, email, needsAccount }
      : { inviteId: invite.id, token },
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
      email: workspaceInvites.email,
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

  await logWorkspaceAudit({
    workspaceId,
    actorId: req.user!.id,
    action: "invite_revoked",
    meta: { inviteId: deleted.id, role: deleted.role },
  });

  sendSuccess(res, deleted, "Invite revoked successfully", 200);
};
