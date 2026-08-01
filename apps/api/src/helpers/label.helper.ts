import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { labels } from "../db/schema.js";

export const getWorkspaceLabel = async (labelId: string, workspaceId: string) => {
  const [label] = await db
    .select()
    .from(labels)
    .where(and(eq(labels.id, labelId), eq(labels.workspaceId, workspaceId)));

  return label;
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
