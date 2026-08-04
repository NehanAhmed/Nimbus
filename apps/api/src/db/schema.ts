import {
  pgTable,
  uuid,
  text,
  timestamp,
  uniqueIndex,
  primaryKey,
  index,
  check,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  refreshTokenHash: text("refresh_token_hash"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export const workspaces = pgTable("workspaces", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id)
      .notNull(),
    userId: uuid("user_id")
      .references(() => usersTable.id)
      .notNull(),
    role: text("role", { enum: ["owner", "admin", "member"] })
      .notNull()
      .default("member"),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (t) => ({
    uniqueMember: uniqueIndex().on(t.workspaceId, t.userId),
  }),
);

export const workspaceInvites = pgTable("workspace_invites", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id)
    .notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  createdById: uuid("created_by_id")
    .references(() => usersTable.id)
    .notNull(),
  role: text("role", { enum: ["admin", "member"] })
    .notNull()
    .default("member"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const issues = pgTable("issues", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id)
    .notNull(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status", { enum: ["todo", "in_progress", "in_review", "done"] })
    .notNull()
    .default("todo"),
  priority: text("priority", {
    enum: ["none", "low", "medium", "high", "urgent"],
  })
    .notNull()
    .default("none"),
  assigneeId: uuid("assignee_id").references(() => usersTable.id),
  createdById: uuid("created_by_id")
    .references(() => usersTable.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  searchVector: text("search_vector"), // tsvector generated column — see migrations/manual_search_vector.sql; drizzle-kit push would revert it to text, so never regenerate this column from this schema
});

export const labels = pgTable(
  "labels",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id)
      .notNull(),
    name: text("name").notNull(),
    color: text("color").notNull(),
  },
  (t) => ({
    uniqueWorkspaceName: uniqueIndex().on(t.workspaceId, t.name),
  }),
);

export const issueLabels = pgTable(
  "issue_labels",
  {
    issueId: uuid("issue_id")
      .references(() => issues.id)
      .notNull(),
    labelId: uuid("label_id")
      .references(() => labels.id)
      .notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.issueId, t.labelId] }),
  }),
);

export const activityLog = pgTable(
  "activity_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    issueId: uuid("issue_id")
      .references(() => issues.id)
      .notNull(),
    userId: uuid("user_id")
      .references(() => usersTable.id)
      .notNull(),
    action: text("action").notNull(), // e.g. "status_changed", "assigned"
    meta: jsonb("meta"), // { from: 'todo', to: 'in_progress' }
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    issueCreatedIdx: index("activity_issue_created_idx").on(
      t.issueId,
      t.createdAt,
    ),
    actionCheck: check(
      "activity_log_action_check",
      sql`${t.action} in ('created', 'updated', 'status_changed', 'assigned', 'unassigned', 'label_added', 'label_removed')`,
    ),
  }),
);
