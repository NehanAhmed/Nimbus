import { Request, Response } from 'express';
import { db } from '../db/index.js';
import { workspaceInvites, workspaces } from '../db/schema.js';
import { authMiddleware } from '../middleware/auth.js';
import { generateWorkspaceInviteSchema, workspaceSchema } from '@nimbus/types/schemas/workspace.js';
import { eq } from 'drizzle-orm';
import { slugify } from '../utils/workspace.js';
import { sendError, sendSuccess } from '../helpers/api.helper.js';
import bcrypt from 'bcrypt';

export const createWorkspace = async (req:Request, res:Response) => {
     const parsed = workspaceSchema.safeParse(req.body);
    if (!parsed.success) {
        sendError(res, 'Invalid request body', 400, parsed.error.format());
        return;
    }

    const { name } = parsed.data;

    const [existing] = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(eq(workspaces.name, name));

    if (existing) {
        sendError(res, "Workspace name already in use", 409, {});
        return;
    }

    const slug = slugify(name);

    const [workspace] = await db
        .insert(workspaces)
        .values({ name, slug })
        .returning();

    if (!workspace) {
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
    const { workspaceId } = req.params;

    const [existing] = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(eq(workspaces.name, name));

    if (existing) {
        sendError(res, "Workspace name already in use", 409, {});
        return;
    }

    const slug = slugify(name);

    const [updatedWorkspace] = await db
        .update(workspaces)
        .set({ name, slug })
        .where(eq(workspaces.id, workspaceId as string))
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

    const { workspaceId, role, expiresAt, createdById } = parsed.data;

    const token = crypto.getRandomValues(new Uint8Array(32)).toString();
    const tokenHash = await bcrypt.hash(token, 12);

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

