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
  boolean,
  integer,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { AuthTokenType, NotificationType } from "@nimbus/types/constants.js";

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  refreshTokenHash: text("refresh_token_hash"),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerifiedAt: timestamp("email_verified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

// One-time email tokens (email verification / password reset). Only the SHA-256
// hash of the token is stored — a leaked dump cannot be used to verify an
// email or reset a password. `expires_at` is enforced at lookup time in
// `utils/tokens.ts`.
export const authTokens = pgTable(
  "auth_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => usersTable.id)
      .notNull(),
    type: text("type", {
      enum: ["email_verification", "password_reset"],
    })
      .$type<AuthTokenType>()
      .notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    tokenHashIdx: uniqueIndex("auth_tokens_token_hash_idx").on(t.tokenHash),
    userTypeIdx: index("auth_tokens_user_type_idx").on(t.userId, t.type),
  }),
);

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

export const issues = pgTable(
  "issues",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id)
      .notNull(),
    // Human-readable per-workspace sequence, surfaced as `NB-123`. The column,
    // its unique index, and the backfill for pre-existing rows all live in the
    // `20260813065525_handy_forgotten_one` migration (which also seeds the
    // workspace_counters table). Never let drizzle-kit push recreate it.
    number: integer("number").notNull(),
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
    // Manual ordering within a status column. Default 0 keeps pre-existing rows
    // stable (they fall back to `createdAt` ordering) until a reorder runs.
    position: integer("position").notNull().default(0),
    assigneeId: uuid("assignee_id").references(() => usersTable.id),
    createdById: uuid("created_by_id")
      .references(() => usersTable.id)
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    searchVector: text("search_vector"), // tsvector generated column — see migrations/manual_search_vector.sql; drizzle-kit push would revert it to text, so never regenerate this column from this schema
  },
  (t) => ({
    workspaceNumberIdx: uniqueIndex("issues_workspace_number_idx").on(
      t.workspaceId,
      t.number,
    ),
    statusPositionIdx: index("issues_status_position_idx").on(
      t.status,
      t.position,
    ),
  }),
);

/**
 * Per-workspace counters for sequentially-issued issue numbers. A row is
 * created lazily on first use; `nextIssueNumber` atomically increments it via
 * `UPDATE ... RETURNING` so concurrent creates never collide.
 */
export const workspaceCounters = pgTable("workspace_counters", {
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id)
    .primaryKey(),
  lastIssueNumber: integer("last_issue_number").notNull().default(0),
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

/**
 * Threaded discussion on an issue, separate from the change activity log.
 * Replies are single-level: a reply to a reply is normalized to the root
 * comment (`parentCommentId` only ever points at a top-level comment), so the
 * client can build a flat tree from a linear, `createdAt`-ordered list.
 */
export const issueComments = pgTable(
  "issue_comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    issueId: uuid("issue_id")
      .references(() => issues.id)
      .notNull(),
    authorId: uuid("author_id")
      .references(() => usersTable.id)
      .notNull(),
    body: text("body").notNull(),
    parentCommentId: uuid("parent_comment_id").references(
      (): AnyPgColumn => issueComments.id,
    ),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    issueCreatedIdx: index("issue_comments_issue_created_idx").on(
      t.issueId,
      t.createdAt,
    ),
    parentIdx: index("issue_comments_parent_idx").on(t.parentCommentId),
  }),
);

/**
 * Users who follow an issue. Creator, assignee, commenters, and anyone @-mentioned
 * are auto-watched; members can also watch/unwatch manually. Watching is what
 * opts a member into `commented`/`status_changed` notifications.
 */
export const issueWatchers = pgTable(
  "issue_watchers",
  {
    issueId: uuid("issue_id")
      .references(() => issues.id)
      .notNull(),
    userId: uuid("user_id")
      .references(() => usersTable.id)
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.issueId, t.userId] }),
    issueIdx: index("issue_watchers_issue_idx").on(t.issueId),
  }),
);

/**
 * In-app notifications for a single recipient, pointing at an issue. `data`
 * holds type-specific context (e.g. `{ from, to }` for `status_changed`,
 * `{ actorName }` for mentions). Rows are created server-side; the client only
 * reads and marks them read. A `notification.created` realtime event is
 * delivered to the recipient's sockets (via `targetUserId`).
 */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .references(() => usersTable.id)
      .notNull(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id)
      .notNull(),
    issueId: uuid("issue_id")
      .references(() => issues.id)
      .notNull(),
    actorId: uuid("actor_id").references(() => usersTable.id),
    type: text("type", { enum: ["assigned", "mentioned", "status_changed", "commented"] })
      .$type<NotificationType>()
      .notNull(),
    data: jsonb("data"),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userReadIdx: index("notifications_user_read_created_idx").on(
      t.userId,
      t.readAt,
      t.createdAt,
    ),
  }),
);
