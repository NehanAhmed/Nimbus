import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { usersTable, workspaceMembers } from "../db/schema.js";

/**
 * Parses `@Name` mentions from free-form text against a workspace's member
 * names. Returns the set of matched member user ids (excluding `excludeUserId`).
 * Matching is case-insensitive and requires the name to be preceded by a word
 * boundary or the start of the string, so `@alex` doesn't match `@alexandra`.
 */

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export interface MentionableMember {
  id: string;
  name: string;
}

/** Returns user ids whose member name appears as `@name` in `text`. */
export function extractMentionedUserIds(
  text: string,
  members: MentionableMember[],
  excludeUserId?: string,
): string[] {
  const matched = new Set<string>();
  for (const member of members) {
    if (member.id === excludeUserId) continue;
    const pattern = new RegExp(
      `(^|[^A-Za-z0-9_])@${escapeRegExp(member.name)}(?![A-Za-z0-9_])`,
      "i",
    );
    if (pattern.test(text)) matched.add(member.id);
  }
  return [...matched];
}

/** All members of a workspace, for mention detection. */
export const getWorkspaceMembers = async (
  workspaceId: string,
): Promise<MentionableMember[]> => {
  const rows = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(workspaceMembers)
    .innerJoin(usersTable, eq(workspaceMembers.userId, usersTable.id))
    .where(eq(workspaceMembers.workspaceId, workspaceId));
  return rows;
};
