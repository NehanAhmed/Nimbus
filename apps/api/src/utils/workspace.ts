import { and, eq, ne } from "drizzle-orm";
import crypto from "node:crypto";
import { db } from "../db/index.js";
import { workspaces } from "../db/schema.js";

export const slugify = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w-]+/g, "") // Remove all non-word chars
    .replace(/-+/g, "-"); // Replace multiple - with single -
};

export const resolveUniqueSlug = async (name: string, excludeId?: string) => {
  const base = slugify(name);
  const [existing] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(
      excludeId
        ? and(eq(workspaces.slug, base), ne(workspaces.id, excludeId))
        : eq(workspaces.slug, base),
    );

  if (!existing) return base;

  return `${base}-${crypto.randomBytes(3).toString("hex")}`;
};
