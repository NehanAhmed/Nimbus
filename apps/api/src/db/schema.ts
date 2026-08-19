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
import type { AuthTokenType, NotificationType, WorkspaceAuditAction } from "@nimbus/types/constants.js";

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  refreshTokenHash: text("refresh_token_hash"),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerifiedAt: timestamp("email_verified_at"),
  avatarUrl: text("avatar_url"),
  avatarFileId: text("avatar_file_id"),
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
  // Email invites (roadmap #13): the invited address, plus the account it maps
  // to. When no account existed at invite time, a passwordless, unverified
  // account is provisioned and `inviteeId` points at it; the recipient
  // completes onboarding via the accept-invite flow (sets a password). For
  // plain shareable links both columns stay null.
  email: text("email"),
  inviteeId: uuid("invitee_id").references(() => usersTable.id),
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
    // Issue type (roadmap #15): bug/task/feature/epic/story. Defaults to "task"
    // so pre-existing rows and plain creates stay a plain task.
    type: text("type", { enum: ["bug", "task", "feature", "epic", "story"] })
      .notNull()
      .default("task"),
    // Integer story-point estimate (roadmap #15), 0–100, nullable (unestimated).
    estimate: integer("estimate"),
    // Set when the issue transitions to `done`, cleared when it leaves `done`.
    // Backs cycle-time, velocity, and burndown analytics; null on pre-migration
    // done rows (analytics falls back to `updatedAt`).
    completedAt: timestamp("completed_at", { withTimezone: true }),
    // Manual ordering within a status column. Default 0 keeps pre-existing rows
    // stable (they fall back to `createdAt` ordering) until a reorder runs.
    position: integer("position").notNull().default(0),
    // Optional planning windows: `startDate` when work may begin, `dueDate` when
    // it must be done. Both nullable; a due date in the past on an open issue is
    // surfaced as "overdue" by the dashboard. Stored as timestamps so the board
    // calendar can render day-precision views without timezone drift.
    startDate: timestamp("start_date", { withTimezone: true }),
    dueDate: timestamp("due_date", { withTimezone: true }),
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
    // Filters + analytics (roadmap #15/#20): type and completed-at grouping.
    typeIdx: index("issues_workspace_type_idx").on(t.workspaceId, t.type),
    completedAtIdx: index("issues_workspace_completed_idx").on(
      t.workspaceId,
      t.completedAt,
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

/**
 * Planning units: a named, dated window of work. A workspace has at most one
 * *active* sprint at a time (enforced by the partial unique index) — a sprint
 * is planned (inactive) until activated, and the board scopes by it. Issues
 * join sprints through `sprintIssues`; an issue with no membership row is
 * "backlog".
 */
export const sprints = pgTable(
  "sprints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id)
      .notNull(),
    name: text("name").notNull(),
    goal: text("goal"),
    startDate: timestamp("start_date", { withTimezone: true }),
    endDate: timestamp("end_date", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    workspaceCreatedIdx: index("sprints_workspace_created_idx").on(
      t.workspaceId,
      t.createdAt,
    ),
    // Enforces "at most one active sprint per workspace". Partial (WHERE
    // is_active) so planned/completed sprints are exempt.
    oneActivePerWorkspace: uniqueIndex("sprints_one_active_per_workspace_idx")
      .on(t.workspaceId)
      .where(sql`${t.isActive} = true`),
  }),
);

export const sprintIssues = pgTable(
  "sprint_issues",
  {
    sprintId: uuid("sprint_id")
      .references(() => sprints.id, { onDelete: "cascade" })
      .notNull(),
    issueId: uuid("issue_id")
      .references(() => issues.id, { onDelete: "cascade" })
      .notNull(),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.sprintId, t.issueId] }),
    issueIdx: index("sprint_issues_issue_idx").on(t.issueId),
  }),
);

/**
 * Directed links between issues (roadmap #16). `type` only ever stores
 * `blocks | related | duplicates` — the author-facing `blocked_by` form is
 * normalized server-side into a reversed `blocks` row (the `blocks` row is
 * what drives the "blocked" flag on the target issue). A `blocks` link must
 * not introduce a cycle, which the controller guards with a depth-limited BFS.
 */
export const issueLinks = pgTable(
  "issue_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    sourceIssueId: uuid("source_issue_id")
      .references(() => issues.id, { onDelete: "cascade" })
      .notNull(),
    targetIssueId: uuid("target_issue_id")
      .references(() => issues.id, { onDelete: "cascade" })
      .notNull(),
    type: text("type", { enum: ["blocks", "related", "duplicates"] })
      .notNull(),
    createdById: uuid("created_by_id")
      .references(() => usersTable.id)
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    uniqueLink: uniqueIndex("issue_links_unique_idx").on(
      t.sourceIssueId,
      t.targetIssueId,
      t.type,
    ),
    sourceIdx: index("issue_links_source_idx").on(t.workspaceId, t.sourceIssueId),
    targetIdx: index("issue_links_target_idx").on(t.workspaceId, t.targetIssueId),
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
 * Workspace-scoped audit trail for administrative actions — separate from the
 * issue-scoped `activity_log`. `workspaceId` + `userId` (the actor) pin each
 * event to a workspace; `meta` carries action-specific detail (e.g.
 * `{ from, to }` for role changes or renames). Written best-effort by
 * `helpers/audit.helper.ts`, never critical-path.
 */
export const workspaceAuditLog = pgTable(
  "workspace_audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => usersTable.id)
      .notNull(),
    action: text("action")
      .$type<WorkspaceAuditAction>()
      .notNull(), // e.g. "member_role_changed"
    meta: jsonb("meta"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    workspaceCreatedIdx: index("workspace_audit_workspace_created_idx").on(
      t.workspaceId,
      t.createdAt,
    ),
    actionCheck: check(
      "workspace_audit_log_action_check",
      sql`${t.action} in ('workspace_created', 'workspace_renamed', 'member_joined', 'member_role_changed', 'member_removed', 'invite_created', 'invite_revoked', 'label_deleted')`,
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

/**
 * Reusable issue templates (roadmap #14): a saved title/description/priority/
 * assignee/labels set that members apply to create new issues in one click.
 * `recurrence` (none|daily|weekly|monthly) makes the scheduler clone the
 * template into a new issue on `next_run_at` and advance the schedule;
 * `next_run_at` is managed exclusively by the scheduler (clients never set it).
 * `labelIds` is a JSONB array of label UUIDs (validated against the workspace
 * before use) — stored inline rather than as a join table since templates are
 * versioned snapshots, not a many-to-many graph. `type`/`estimate` are cloned
 * onto issues created from the template (roadmap #15).
 */
export const issueTemplates = pgTable(
  "issue_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    name: text("name").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    priority: text("priority", {
      enum: ["none", "low", "medium", "high", "urgent"],
    })
      .notNull()
      .default("none"),
    type: text("type", { enum: ["bug", "task", "feature", "epic", "story"] })
      .notNull()
      .default("task"),
    estimate: integer("estimate"),
    assigneeId: uuid("assignee_id").references(() => usersTable.id),
    labelIds: jsonb("label_ids").$type<string[]>().notNull().default([]),
    recurrence: text("recurrence", {
      enum: ["none", "daily", "weekly", "monthly"],
    })
      .notNull()
      .default("none"),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }),
    createdById: uuid("created_by_id")
      .references(() => usersTable.id)
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    workspaceNameIdx: uniqueIndex("issue_templates_workspace_name_idx").on(
      t.workspaceId,
      t.name,
    ),
    workspaceCreatedIdx: index("issue_templates_workspace_created_idx").on(
      t.workspaceId,
      t.createdAt,
    ),
    // Lets the scheduler pick due templates cheaply: WHERE next_run_at <= now().
    nextRunIdx: index("issue_templates_next_run_idx").on(t.nextRunAt),
  }),
);

/**
 * Saved issue-list views (roadmap #18): a named snapshot of board filters.
 * `filters` is a JSONB object matching `viewFiltersSchema` (status/priority/
 * type/assignee/label/search/due/estimate) — deliberately WITHOUT a sprint
 * `scope`, since a saved view is workspace-wide. `shared` views are visible to
 * every workspace member; private ones only to `ownerId`. One name per owner
 * per workspace.
 */
export const savedViews = pgTable(
  "saved_views",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    ownerId: uuid("owner_id")
      .references(() => usersTable.id, { onDelete: "cascade" })
      .notNull(),
    name: text("name").notNull(),
    filters: jsonb("filters").$type<Record<string, unknown>>().notNull().default({}),
    shared: boolean("shared").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    ownerNameIdx: uniqueIndex("saved_views_owner_name_idx").on(
      t.workspaceId,
      t.ownerId,
      t.name,
    ),
    // Shared views are listed for every member; private ones are filtered by
    // ownerId. This index serves both the list query and the shared-window scan.
    workspaceSharedIdx: index("saved_views_workspace_shared_idx").on(
      t.workspaceId,
      t.shared,
    ),
  }),
);
