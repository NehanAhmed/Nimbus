import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { labels } from "../db/schema.js";

export const getWorkspaceLabel = async (labelId: string, workspaceId: string) => {
  const [label] = await db
    .select()
    .from(labels)
    .where(and(eq(labels.id, labelId), eq(labels.workspaceId, workspaceId)));

  return label;
};

/**
 * True when every label id exists in the workspace. Empty sets trivially pass.
 * Used by create/update/bulk endpoints before persisting label changes.
 */
export const validateWorkspaceLabels = async (
  workspaceId: string,
  labelIds: string[],
): Promise<boolean> => {
  const uniqueLabelIds = [...new Set(labelIds)];
  if (uniqueLabelIds.length === 0) return true;

  const found = await db
    .select({ id: labels.id })
    .from(labels)
    .where(
      and(
        eq(labels.workspaceId, workspaceId),
        inArray(labels.id, uniqueLabelIds),
      ),
    );

  return found.length === uniqueLabelIds.length;
};

export const labelNameExists = async (
  workspaceId: string,
  name: string,
  excludeLabelId?: string,
) => {
  const filters = [
    eq(labels.workspaceId, workspaceId),
    sql`lower(${labels.name}) = lower(${name})`,
  ];
  if (excludeLabelId) {
    filters.push(ne(labels.id, excludeLabelId));
  }

  const [existing] = await db
    .select({ id: labels.id })
    .from(labels)
    .where(and(...filters));

  return Boolean(existing);
};
