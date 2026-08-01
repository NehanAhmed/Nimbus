import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { workspaceMembers } from "../db/schema.js";

export const getWorkspaceMembership = async (userId: string, workspaceId: string) => {
  const [membership] = await db
    .select({
      id: workspaceMembers.id,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId),
      ),
    );

  return membership;
};
