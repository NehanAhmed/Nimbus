import { Request, Response } from 'express';
import { db } from '../db/index.js';
import { activityLog, issueLabels, issues, labels, usersTable, workspaceInvites, workspaceMembers, workspaces } from '../db/schema.js';
import { generateWorkspaceInviteSchema, joinWorkspaceSchema, updateMemberRoleSchema, workspaceSchema } from '@nimbus/types/schemas/workspace.js';
import { and, count, eq, inArray, ne } from 'drizzle-orm';
import { slugify } from '../utils/workspace.js';
import { getWorkspaceMembership } from '../helpers/workspace.helper.js';
import { outranks } from '../helpers/rbac.js';
import { sendError, sendSuccess } from '../helpers/api.helper.js';
import bcrypt from 'bcrypt';
import { BCRYPT_SALT_ROUNDS } from '@nimbus/types/constants.js';
import crypto from 'node:crypto';
export const listMyWorkspaces = async (req: Request, res: Response) => {
    const userId = req.user!.id;

    const memberships = await db
        .select({
            id: workspaces.id,
            name: workspaces.name,
            slug: workspaces.slug,
            role: workspaceMembers.role,
            joinedAt: workspaceMembers.joinedAt,
        })
        .from(workspaceMembers)
        .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
        .where(eq(workspaceMembers.userId, userId));

    sendSuccess(res, memberships, "Workspaces retrieved successfully");
}

export const createWorkspace = async (req:Request, res:Response) => {
     const parsed = workspaceSchema.safeParse(req.body);
    if (!parsed.success) {
        sendError(res, 'Invalid request body', 400, parsed.error.format());
        return;
    }

    const { name } = parsed.data;
    const userId = req.user!.id;

    const [existing] = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(eq(workspaces.name, name));

    if (existing) {
        sendError(res, "Workspace name already in use", 409, {});
        return;
    }

    const slug = slugify(name);

    const [existingSlug] = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(eq(workspaces.slug, slug));

    if (existingSlug) {
        sendError(res, "Workspace name already in use", 409, {});
        return;
    }

    const [workspace] = await db
        .insert(workspaces)
        .values({ name, slug })
        .returning();

    if (!workspace) {
        sendError(res, "Failed to create workspace", 500, {});
        return;
    }

    try {
        await db.insert(workspaceMembers).values({
            workspaceId: workspace.id,
            userId,
            role: "owner",
        });
    } catch {
        await db.delete(workspaces).where(eq(workspaces.id, workspace.id));
        sendError(res, "Failed to create workspace", 500, {});
        return;
    }

    sendSuccess(res, workspace, "Workspace created successfully", 201);
}

export const updateWorkspaceName = async (req: Request, res: Response) => {
    const parsed = workspaceSchema.safeParse(req.body)

    if(!parsed.success){
        sendError(res, 'Invalid request body', 400, parsed.error.format());
        return;
    }

    const { name } = parsed.data;
    const workspaceId = req.membership!.workspaceId;

    const [existing] = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(and(eq(workspaces.name, name), ne(workspaces.id, workspaceId)));

    if (existing) {
        sendError(res, "Workspace name already in use", 409, {});
        return;
    }

    const slug = slugify(name);

    const [existingSlug] = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(and(eq(workspaces.slug, slug), ne(workspaces.id, workspaceId)));

    if (existingSlug) {
        sendError(res, "Workspace name already in use", 409, {});
        return;
    }

    const [updatedWorkspace] = await db
        .update(workspaces)
        .set({ name, slug })
        .where(eq(workspaces.id, workspaceId))
        .returning();

    if (!updatedWorkspace) {
        sendError(res, "Failed to update workspace", 500, {});
        return;
    }
    sendSuccess(res, updatedWorkspace, "Workspace updated successfully", 200);
}

export const generateWorkspaceInvite = async (req: Request, res: Response) => {
    const parsed = generateWorkspaceInviteSchema.safeParse(req.body);
    if (!parsed.success) {
        sendError(res, 'Invalid request body', 400, parsed.error.format());
        return;
    }

    const { role, expiresAt } = parsed.data;
    const createdById = req.user!.id;
    const workspaceId = req.membership!.workspaceId;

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

    sendSuccess(res, { inviteId: invite.id, token }, "Invite generated successfully", 201);
}

export const joinWorkspace = async (req: Request, res: Response) => {
    const parsed = joinWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
        sendError(res, 'Invalid request body', 400, parsed.error.format());
        return;
    }

    const { inviteId, token } = parsed.data;
    const userId = req.user!.id;

    const [invite] = await db
        .select()
        .from(workspaceInvites)
        .where(eq(workspaceInvites.id, inviteId));

    if (!invite) {
        sendError(res, "Invite not found", 404, {});
        return;
    }

    const valid = await bcrypt.compare(token, invite.tokenHash);
    if (!valid) {
        sendError(res, "Invalid invite code", 401, {});
        return;
    }

    if (invite.expiresAt < new Date()) {
        sendError(res, "Invite has expired", 410, {});
        return;
    }

    const existingMember = await getWorkspaceMembership(userId, invite.workspaceId);

    if (existingMember) {
        sendError(res, "Already a member of this workspace", 409, {});
        return;
    }

    const [member] = await db
        .insert(workspaceMembers)
        .values({
            workspaceId: invite.workspaceId,
            userId,
            role: invite.role,
        })
        .returning();

    if (!member) {
        sendError(res, "Failed to join workspace", 500, {});
        return;
    }

    sendSuccess(res, member, "Joined workspace successfully", 201);
}

export const updateMemberRole = async (req: Request, res: Response) => {
    const parsed = updateMemberRoleSchema.safeParse(req.body);
    if (!parsed.success) {
        sendError(res, 'Invalid request body', 400, parsed.error.format());
        return;
    }

    const { role } = parsed.data;
    const workspaceId = req.membership!.workspaceId;
    const userId = typeof req.params.userId === "string" ? req.params.userId : undefined;

    if (!userId) {
        sendError(res, "Invalid request", 400, {});
        return;
    }

    const target = await getWorkspaceMembership(userId, workspaceId);

    if (!target) {
        sendError(res, "Member not found", 404, {});
        return;
    }

    if (target.role === "owner") {
        sendError(res, "Cannot change the owner's role", 403, {});
        return;
    }

    if (!outranks(req.membership!.role, target.role)) {
        sendError(res, "You do not have permission to change this member's role", 403, {});
        return;
    }

    const [updated] = await db
        .update(workspaceMembers)
        .set({ role })
        .where(and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.userId, userId)
        ))
        .returning();

    if (!updated) {
        sendError(res, "Failed to update member role", 500, {});
        return;
    }

    sendSuccess(res, updated, "Member role updated successfully", 200);
}

export const getWorkspace = async (req: Request, res: Response) => {
    const workspaceId = req.membership!.workspaceId;

    const [workspace] = await db
        .select({
            id: workspaces.id,
            name: workspaces.name,
            slug: workspaces.slug,
            createdAt: workspaces.createdAt,
        })
        .from(workspaces)
        .where(eq(workspaces.id, workspaceId));

    if (!workspace) {
        sendError(res, "Workspace not found", 404, {});
        return;
    }

    const [row] = await db
        .select({ memberCount: count() })
        .from(workspaceMembers)
        .where(eq(workspaceMembers.workspaceId, workspaceId));

    sendSuccess(res, { ...workspace, memberCount: row?.memberCount ?? 0 }, "Workspace retrieved successfully");
}

export const deleteWorkspace = async (req: Request, res: Response) => {
    const workspaceId = req.membership!.workspaceId;

    const issueIds = db
        .select({ id: issues.id })
        .from(issues)
        .where(eq(issues.workspaceId, workspaceId));

    await db.delete(issueLabels).where(inArray(issueLabels.issueId, issueIds));
    await db.delete(activityLog).where(inArray(activityLog.issueId, issueIds));
    await db.delete(issues).where(eq(issues.workspaceId, workspaceId));
    await db.delete(labels).where(eq(labels.workspaceId, workspaceId));
    await db.delete(workspaceInvites).where(eq(workspaceInvites.workspaceId, workspaceId));
    await db.delete(workspaceMembers).where(eq(workspaceMembers.workspaceId, workspaceId));

    const [deleted] = await db
        .delete(workspaces)
        .where(eq(workspaces.id, workspaceId))
        .returning();

    if (!deleted) {
        sendError(res, "Workspace not found", 404, {});
        return;
    }

    sendSuccess(res, deleted, "Workspace deleted successfully", 200);
}

export const listWorkspaceMembers = async (req: Request, res: Response) => {
    const workspaceId = req.membership!.workspaceId;

    const members = await db
        .select({
            id: usersTable.id,
            name: usersTable.name,
            email: usersTable.email,
            role: workspaceMembers.role,
            joinedAt: workspaceMembers.joinedAt,
        })
        .from(workspaceMembers)
        .innerJoin(usersTable, eq(workspaceMembers.userId, usersTable.id))
        .where(eq(workspaceMembers.workspaceId, workspaceId));

    sendSuccess(res, members, "Members retrieved successfully");
}

export const removeWorkspaceMember = async (req: Request, res: Response) => {
    const workspaceId = req.membership!.workspaceId;
    const actorId = req.user!.id;
    const userId = typeof req.params.userId === "string" ? req.params.userId : undefined;

    if (!userId) {
        sendError(res, "Invalid request", 400, {});
        return;
    }

    const target = await getWorkspaceMembership(userId, workspaceId);

    if (!target) {
        sendError(res, "Member not found", 404, {});
        return;
    }

    if (userId === actorId) {
        sendError(res, "Cannot remove yourself", 403, {});
        return;
    }

    if (target.role === "owner") {
        sendError(res, "Cannot remove the owner", 403, {});
        return;
    }

    if (!outranks(req.membership!.role, target.role)) {
        sendError(res, "You do not have permission to remove this member", 403, {});
        return;
    }

    const [deleted] = await db
        .delete(workspaceMembers)
        .where(and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.userId, userId)
        ))
        .returning();

    if (!deleted) {
        sendError(res, "Member not found", 404, {});
        return;
    }

    sendSuccess(res, deleted, "Member removed successfully", 200);
}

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
}

export const revokeWorkspaceInvite = async (req: Request, res: Response) => {
    const workspaceId = req.membership!.workspaceId;
    const inviteId = typeof req.params.inviteId === "string" ? req.params.inviteId : undefined;

    if (!inviteId) {
        sendError(res, "Invalid request", 400, {});
        return;
    }

    const [deleted] = await db
        .delete(workspaceInvites)
        .where(and(
            eq(workspaceInvites.id, inviteId),
            eq(workspaceInvites.workspaceId, workspaceId)
        ))
        .returning();

    if (!deleted) {
        sendError(res, "Invite not found", 404, {});
        return;
    }

    sendSuccess(res, deleted, "Invite revoked successfully", 200);
}

