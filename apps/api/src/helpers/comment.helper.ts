import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { issueComments } from "../db/schema.js";

export const getCommentById = async (commentId: string) => {
  const [comment] = await db
    .select()
    .from(issueComments)
    .where(eq(issueComments.id, commentId));

  return comment;
};

/**
 * Normalizes a reply's parent to a top-level comment (single-level threading,
 * Linear-style). Given a candidate `parentCommentId` that belongs to `issueId`:
 * - `null` → returns `null` (a new root comment)
 * - a top-level comment → returned as-is
 * - a reply → its own root parent is returned, so replies to replies collapse
 *   onto the root thread
 * Returns `undefined` when the parent doesn't exist or belongs to another issue
 * (the caller treats that as a validation error).
 */
export const resolveThreadParent = async (
  parentCommentId: string | null | undefined,
  issueId: string,
): Promise<string | null | undefined> => {
  if (!parentCommentId) return null;

  const parent = await getCommentById(parentCommentId);
  if (!parent || parent.issueId !== issueId) return undefined;

  if (parent.parentCommentId) {
    return parent.parentCommentId;
  }
  return parent.id;
};
