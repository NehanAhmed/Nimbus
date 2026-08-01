import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { issues } from "../db/schema.js";

export const getWorkspaceIssue = async (issueId: string, workspaceId: string) => {
  const [issue] = await db
    .select()
    .from(issues)
    .where(and(eq(issues.id, issueId), eq(issues.workspaceId, workspaceId)));

  return issue;
};
