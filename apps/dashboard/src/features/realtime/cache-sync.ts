import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { UserResponse } from "@nimbus/types/types/auth.js";
import { authQueryKeys } from "../auth/queries/query-keys";
import { workspaceQueryKeys } from "../workspaces/queries/query-keys";
import { issueQueryKeys } from "../issues/queries/query-keys";
import { labelQueryKeys } from "../labels/queries/query-keys";
import { sprintQueryKeys } from "../sprints/queries/query-keys";
import { templateQueryKeys } from "../templates/queries/query-keys";
import type { Sprint } from "../sprints/api/sprints-api";
import type { WorkspaceSummary } from "../workspaces/api/workspaces-api";
import type { WorkspaceMember } from "../workspaces/api/members-api";
import type { WorkspaceLabel } from "../labels/api/labels-api";
import type { IssueTemplate } from "../templates/api/templates-api";
import type {
  IssueDetail,
  IssueLabel,
  IssueSummary,
  Paginated,
} from "../issues/api/issues-api";
import type {
  IssueLinkAddedRow,
  IssueLinkRow,
  IssueRow,
  IssueReorderRow,
  IssueUnblockedRow,
  LabelRow,
  MemberRow,
  SprintIssuesRow,
  SprintRow,
  TemplateAppliedRow,
  TemplateRow,
  WorkspaceEvent,
  WorkspaceRow,
  CommentRow,
  SavedViewRow,
} from "./event-types";
import type { IssueComment } from "../comments/api/comments-api";
import { commentQueryKeys } from "../comments/queries/query-keys";
import { notificationQueryKeys } from "../notifications/queries/query-keys";
import { viewQueryKeys } from "../views/queries/query-keys";
import { analyticsQueryKeys } from "../analytics/queries/query-keys";
import type { SavedView } from "../views/api/views-api";

type IssueListCache = InfiniteData<Paginated<IssueSummary>>;
type CommentListCache = InfiniteData<Paginated<IssueComment>>;

/**
 * The server sends raw rows with no nested relations, while the dashboard's
 * caches are keyed by workspace *slug* (the URL identifier) and issue list
 * items carry resolved `labels`. Every handler below bridges those gaps:
 *
 * - workspace `id` (UUID) → slug via the workspace list cache;
 * - `issue.*` payloads patch scalar fields in place and preserve cached labels;
 * - label/member events patch their owning caches directly.
 *
 * Unknown workspaces are ignored until the workspace list refetches (events
 * can only be delivered for workspaces we're subscribed to, so this is a
 * transient race, not a silent drop).
 */

/** `setQueriesData`/`getQueriesData` guard: infinite list queries, not detail/activity. */
function isIssueListCache(value: unknown): value is IssueListCache {
  if (
    typeof value !== "object" ||
    value === null ||
    !Array.isArray((value as IssueListCache).pages)
  ) {
    return false;
  }
  const firstItem = (value as IssueListCache).pages[0]?.items?.[0];
  return (
    typeof firstItem === "object" &&
    firstItem !== null &&
    "status" in firstItem &&
    "title" in firstItem &&
    Array.isArray(firstItem.labels)
  );
}

/** Detail cache guard: plain issue objects carrying a resolved `labels` array. */
function isIssueDetail(value: unknown): value is IssueDetail {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    Array.isArray(candidate.labels) &&
    !Array.isArray((value as { pages?: unknown }).pages)
  );
}

/** Resolves a workspace's slug from its id using the workspace list cache. */
function resolveSlug(queryClient: QueryClient, workspaceId: string): string | undefined {
  const workspaces = queryClient.getQueryData<WorkspaceSummary[]>(workspaceQueryKeys.list);
  return workspaces?.find((workspace) => workspace.id === workspaceId)?.slug;
}

/** The signed-in user's id from the auth profile cache, if loaded. */
function getCurrentUserId(queryClient: QueryClient): string | undefined {
  return queryClient.getQueryData<UserResponse>(authQueryKeys.profile)?.id;
}

/** Removes every cache for a workspace's slug (list, issues, labels, members). */
function clearWorkspaceCaches(queryClient: QueryClient, slug: string): void {
  queryClient.removeQueries({ queryKey: ["workspaces", slug] });
}

/** Refetches all issue caches (lists, detail, activity) for a slug. */
function invalidateIssueQueries(queryClient: QueryClient, slug: string): void {
  queryClient.invalidateQueries({
    queryKey: ["workspaces", slug, "issues"],
  });
}

/** Refetches the analytics cache for a slug (issue data feeds it). */
function invalidateAnalytics(queryClient: QueryClient, slug: string): void {
  queryClient.invalidateQueries({
    queryKey: analyticsQueryKeys.detail(slug),
  });
}

function patchIssueSummary(issue: IssueSummary, row: IssueRow): IssueSummary {
  return {
    ...issue,
    number: row.number,
    position: row.position,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    type: row.type,
    estimate: row.estimate,
    completedAt: row.completedAt,
    startDate: row.startDate,
    dueDate: row.dueDate,
    sprintId: row.sprintId ?? null,
    assigneeId: row.assigneeId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function patchIssueDetail(issue: IssueDetail, row: IssueRow): IssueDetail {
  return {
    ...issue,
    number: row.number,
    position: row.position,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    type: row.type,
    estimate: row.estimate,
    completedAt: row.completedAt,
    startDate: row.startDate,
    dueDate: row.dueDate,
    sprintId: row.sprintId ?? null,
    assigneeId: row.assigneeId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** Patches the `labels` array embedded in an issue with a (possibly changed) label. */
function patchEmbeddedLabels(labels: IssueLabel[], label: LabelRow): IssueLabel[] {
  return labels.map((item) =>
    item.id === label.id
      ? { ...item, name: label.name, color: label.color }
      : item,
  );
}

/** Strips a deleted label from an issue's embedded `labels` array. */
function removeEmbeddedLabel(labels: IssueLabel[], labelId: string): IssueLabel[] {
  return labels.filter((item) => item.id !== labelId);
}

/** Re-inserts a label into its cached (name-sorted) list. */
function upsertLabel(
  labels: WorkspaceLabel[] | undefined,
  label: WorkspaceLabel,
): WorkspaceLabel[] {
  if (!labels) return [label];
  const without = labels.filter((item) => item.id !== label.id);
  return [...without, label].sort((a, b) => a.name.localeCompare(b.name));
}

/** Re-inserts a template into its cached (name-sorted) list. */
function upsertTemplate(
  templates: IssueTemplate[] | undefined,
  template: IssueTemplate,
): IssueTemplate[] {
  if (!templates) return [template];
  const without = templates.filter((item) => item.id !== template.id);
  return [...without, template].sort((a, b) => a.name.localeCompare(b.name));
}

/** Builds a `Sprint` from a realtime row, defaulting the computed count. */
function sprintFromRow(row: SprintRow): Sprint {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    goal: row.goal ?? null,
    startDate: row.startDate ?? null,
    endDate: row.endDate ?? null,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    issueCount: 0,
  };
}

/** Re-inserts a sprint into its cached (newest-first) list. */
function upsertSprint(
  sprints: Sprint[] | undefined,
  row: SprintRow,
): Sprint[] {
  if (!sprints) return [sprintFromRow(row)];
  const existing = sprints.find((item) => item.id === row.id);
  const without = sprints.filter((item) => item.id !== row.id);
  return [
    ...without,
    { ...sprintFromRow(row), issueCount: existing?.issueCount ?? 0 },
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/**
 * Re-points the `sprintId` of every cached issue in `issueIds` to `sprintId`
 * (null moves them to backlog). The backend handles membership, so the client
 * only mirrors the scalar; sprint `issueCount` is reconciled by refetch.
 */
function handleSprintIssuesChanged(
  queryClient: QueryClient,
  row: SprintIssuesRow,
  sprintId: string | null,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  const affected = new Set(row.issueIds);
  queryClient.setQueriesData<IssueListCache | IssueDetail>(
    { queryKey: ["workspaces", slug, "issues"] },
    (old) => {
      if (isIssueListCache(old)) {
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((issue) =>
              affected.has(issue.id) ? { ...issue, sprintId } : issue,
            ),
          })),
        };
      }
      if (isIssueDetail(old)) {
        return affected.has(old.id) ? { ...old, sprintId } : old;
      }
      return old;
    },
  );

  queryClient.invalidateQueries({ queryKey: sprintQueryKeys.list(slug) });
}

function handleSprintCreated(queryClient: QueryClient, row: SprintRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<Sprint[]>(
    sprintQueryKeys.list(slug),
    (old) => upsertSprint(old, row),
  );
}

function handleSprintUpdated(queryClient: QueryClient, row: SprintRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<Sprint[]>(
    sprintQueryKeys.list(slug),
    (old) => upsertSprint(old, row),
  );
}

function handleSprintDeleted(
  queryClient: QueryClient,
  row: SprintRow & { issueIds?: string[] },
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  queryClient.setQueryData<Sprint[]>(
    sprintQueryKeys.list(slug),
    (old) => old?.filter((item) => item.id !== row.id),
  );

  // Its issues fall back to backlog.
  if (row.issueIds && row.issueIds.length > 0) {
    handleSprintIssuesChanged(
      queryClient,
      { workspaceId: row.workspaceId, sprintId: row.id, issueIds: row.issueIds },
      null,
    );
  }
}

function handleIssueCreated(queryClient: QueryClient, row: IssueRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  // A new issue may match any active filter set; refetch so it lands in the
  // right columns. The payload carries no labels, so there is nothing safe to
  // optimistically insert.
  invalidateIssueQueries(queryClient, slug);
  invalidateAnalytics(queryClient, slug);
}

function handleIssueUpdated(queryClient: QueryClient, row: IssueRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  // Patch scalars in place so cards and the detail view move instantly, then
  // invalidate to reconcile embedded labels and ordering from the server.
  queryClient.setQueriesData<IssueListCache>(
    { queryKey: ["workspaces", slug, "issues"] },
    (old) => {
      if (!isIssueListCache(old)) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.map((issue) =>
            issue.id === row.id ? patchIssueSummary(issue, row) : issue,
          ),
        })),
      };
    },
  );

  queryClient.setQueryData<IssueDetail>(
    issueQueryKeys.detail(slug, row.id),
    (old) => (old ? patchIssueDetail(old, row) : old),
  );

  invalidateIssueQueries(queryClient, slug);
  invalidateAnalytics(queryClient, slug);
}

function handleIssueDeleted(queryClient: QueryClient, row: IssueRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  queryClient.setQueriesData<IssueListCache>(
    { queryKey: ["workspaces", slug, "issues"] },
    (old) => {
      if (!isIssueListCache(old)) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          items: page.items.filter((issue) => issue.id !== row.id),
        })),
      };
    },
  );

  queryClient.removeQueries({ queryKey: issueQueryKeys.detail(slug, row.id) });
  queryClient.removeQueries({ queryKey: issueQueryKeys.activity(slug, row.id) });
  invalidateAnalytics(queryClient, slug);
}

function handleIssueReordered(
  queryClient: QueryClient,
  row: IssueReorderRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  // The persisted column order can't be reconstructed from scalar patches;
  // refetch so every listener's board reconciles to the new positions.
  invalidateIssueQueries(queryClient, slug);
}

/** Refetches the links caches for both ends of a link. */
function invalidateLinkQueries(
  queryClient: QueryClient,
  slug: string,
  sourceIssueId: string,
  targetIssueId: string,
): void {
  queryClient.invalidateQueries({
    queryKey: issueQueryKeys.links(slug, sourceIssueId),
  });
  queryClient.invalidateQueries({
    queryKey: issueQueryKeys.links(slug, targetIssueId),
  });
}

/**
 * A link between two issues invalidates both ends' link caches. A `blocks`
 * link also changes the target's blocked flag, so the issue list/detail
 * caches are refetched too (the scalar is not patchable — it derives from a
 * subquery).
 */
function handleIssueLinkAdded(
  queryClient: QueryClient,
  row: IssueLinkAddedRow,
): void {
  const slug = resolveSlug(queryClient, row.link.workspaceId);
  if (!slug) return;

  invalidateLinkQueries(
    queryClient,
    slug,
    row.link.sourceIssueId,
    row.link.targetIssueId,
  );

  if (row.link.type === "blocks") {
    invalidateIssueQueries(queryClient, slug);
  }
}

function handleIssueLinkRemoved(
  queryClient: QueryClient,
  row: IssueLinkRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  invalidateLinkQueries(queryClient, slug, row.sourceIssueId, row.targetIssueId);
}

/**
 * A `blocks` link was removed; the target issue's blocked flag changed. The
 * payload carries the recomputed `blocked`, which is not patchable (it's a
 * derived subquery), so the issue list/detail caches are refetched.
 */
function handleIssueUnblocked(
  queryClient: QueryClient,
  row: IssueUnblockedRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  invalidateIssueQueries(queryClient, slug);
}

function handleLabelCreated(queryClient: QueryClient, row: LabelRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<WorkspaceLabel[]>(
    labelQueryKeys.list(slug),
    (old) => upsertLabel(old, row),
  );
}

function handleLabelUpdated(queryClient: QueryClient, row: LabelRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  queryClient.setQueryData<WorkspaceLabel[]>(
    labelQueryKeys.list(slug),
    (old) => upsertLabel(old, row),
  );

  // Propagate the rename/color change to every issue carrying the label.
  queryClient.setQueriesData<IssueListCache | IssueDetail>(
    { queryKey: ["workspaces", slug, "issues"] },
    (old) => {
      if (isIssueListCache(old)) {
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((issue) => ({
              ...issue,
              labels: patchEmbeddedLabels(issue.labels, row),
            })),
          })),
        };
      }
      if (isIssueDetail(old)) {
        return { ...old, labels: patchEmbeddedLabels(old.labels, row) };
      }
      return old;
    },
  );
}

function handleLabelDeleted(queryClient: QueryClient, row: LabelRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  queryClient.setQueryData<WorkspaceLabel[]>(
    labelQueryKeys.list(slug),
    (old) => old?.filter((label) => label.id !== row.id),
  );

  // Strip the label from every issue that carries it.
  queryClient.setQueriesData<IssueListCache | IssueDetail>(
    { queryKey: ["workspaces", slug, "issues"] },
    (old) => {
      if (isIssueListCache(old)) {
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((issue) => ({
              ...issue,
              labels: removeEmbeddedLabel(issue.labels, row.id),
            })),
          })),
        };
      }
      if (isIssueDetail(old)) {
        return { ...old, labels: removeEmbeddedLabel(old.labels, row.id) };
      }
      return old;
    },
  );
}

/** Appends a new comment to the issue's thread cache (all loaded pages). */
function upsertComment(
  cache: CommentListCache | undefined,
  comment: IssueComment,
): CommentListCache | undefined {
  if (!cache || !Array.isArray(cache.pages)) return cache;
  return {
    ...cache,
    pages: cache.pages.map((page) => {
      const exists = page.items.some((item) => item.id === comment.id);
      return {
        ...page,
        items: exists
          ? page.items.map((item) => (item.id === comment.id ? comment : item))
          : [...page.items, comment],
        total: Math.max(page.total, page.items.length + (exists ? 0 : 1)),
      };
    }),
  };
}

/** Removes a comment (and its collapsed replies) from the thread cache. */
function removeComment(
  cache: CommentListCache | undefined,
  removedIds: Set<string>,
): CommentListCache | undefined {
  if (!cache || !Array.isArray(cache.pages)) return cache;
  return {
    ...cache,
    pages: cache.pages.map((page) => ({
      ...page,
      items: page.items.filter((item) => !removedIds.has(item.id)),
    })),
  };
}

/** Patches a comment's scalar fields in every loaded page of the thread. */
function patchComment(
  cache: CommentListCache | undefined,
  comment: IssueComment,
): CommentListCache | undefined {
  if (!cache || !Array.isArray(cache.pages)) return cache;
  return {
    ...cache,
    pages: cache.pages.map((page) => ({
      ...page,
      items: page.items.map((item) =>
        item.id === comment.id
          ? { ...item, ...comment, author: comment.author ?? item.author }
          : item,
      ),
    })),
  };
}

function handleCommentCreated(
  queryClient: QueryClient,
  row: CommentRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  // The created payload carries the author (the HTTP response does too), so it
  // can be inserted directly; a refetch reconciles ordering/parents.
  const comment = commentFromRow(row);
  if (!comment) return;
  queryClient.setQueryData<CommentListCache>(
    commentQueryKeys.list(slug, row.issueId),
    (old) => upsertComment(old, comment),
  );
  queryClient.invalidateQueries({
    queryKey: commentQueryKeys.list(slug, row.issueId),
  });
}

function handleCommentUpdated(
  queryClient: QueryClient,
  row: CommentRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  const comment = commentFromRow(row);
  if (!comment) return;
  queryClient.setQueryData<CommentListCache>(
    commentQueryKeys.list(slug, row.issueId),
    (old) => patchComment(old, comment),
  );
}

function handleCommentDeleted(
  queryClient: QueryClient,
  row: CommentRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  const removed = new Set<string>([row.id]);
  for (const id of row.deletedCommentIds ?? []) removed.add(id);
  queryClient.setQueryData<CommentListCache>(
    commentQueryKeys.list(slug, row.issueId),
    (old) => removeComment(old, removed),
  );
}

/** Builds an `IssueComment` from a realtime row, tolerating a missing author. */
function commentFromRow(row: CommentRow): IssueComment | undefined {
  return {
    id: row.id,
    issueId: row.issueId,
    authorId: row.authorId,
    body: row.body,
    parentCommentId: row.parentCommentId ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author:
      row.author ?? { id: row.authorId, name: "Unknown", avatarUrl: null },
  };
}

function handleNotificationCreated(queryClient: QueryClient): void {
  // Notifications are targeted at the current user and carry no issue/workspace
  // join, so refetch the feed (both "all" and "unread" caches share the badge
  // count). A new unread item also bumps the bell's badge.
  queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list() });
  queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(true) });
}

function handleTemplateCreated(queryClient: QueryClient, row: TemplateRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<IssueTemplate[]>(
    templateQueryKeys.list(slug),
    (old) => upsertTemplate(old, templateFromRow(row)),
  );
}

function handleTemplateUpdated(queryClient: QueryClient, row: TemplateRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<IssueTemplate[]>(
    templateQueryKeys.list(slug),
    (old) => upsertTemplate(old, templateFromRow(row)),
  );
}

function handleTemplateDeleted(queryClient: QueryClient, row: TemplateRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<IssueTemplate[]>(
    templateQueryKeys.list(slug),
    (old) => old?.filter((template) => template.id !== row.id),
  );
}

function handleTemplateApplied(
  queryClient: QueryClient,
  row: TemplateAppliedRow,
): void {
  const slug = resolveSlug(queryClient, row.issue.workspaceId);
  if (!slug) return;
  // The materialized issue is delivered as its own `issue.created` event (and
  // carries no labels), so a refetch — not a cache insert — reconciles it.
  invalidateIssueQueries(queryClient, slug);
}

/** Builds an `IssueTemplate` from a realtime row (the API shape already matches). */
function templateFromRow(row: TemplateRow): IssueTemplate {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    title: row.title,
    description: row.description,
    priority: row.priority,
    type: row.type,
    estimate: row.estimate,
    assigneeId: row.assigneeId,
    labelIds: row.labelIds,
    recurrence: row.recurrence,
    nextRunAt: row.nextRunAt,
    createdById: row.createdById,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function handleMemberAdded(queryClient: QueryClient, row: MemberRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  // The membership row lacks name/email, so a refetch is required.
  queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.members(slug) });
  // The detail page's member count also changes.
  queryClient.invalidateQueries({
    queryKey: workspaceQueryKeys.detail(slug),
    exact: true,
  });
  if (row.userId === getCurrentUserId(queryClient)) {
    queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.list });
  }
}

function handleViewCreated(
  queryClient: QueryClient,
  row: SavedViewRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<SavedView[]>(
    viewQueryKeys.list(slug),
    (old) => upsertView(old, viewFromRow(row)),
  );
}

function handleViewUpdated(
  queryClient: QueryClient,
  row: SavedViewRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<SavedView[]>(
    viewQueryKeys.list(slug),
    (old) => upsertView(old, viewFromRow(row)),
  );
}

function handleViewDeleted(
  queryClient: QueryClient,
  row: SavedViewRow,
): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  queryClient.setQueryData<SavedView[]>(
    viewQueryKeys.list(slug),
    (old) => old?.filter((view) => view.id !== row.id),
  );
}

/** Upserts a view into the list, keeping it name-sorted. */
function upsertView(list: SavedView[] | undefined, view: SavedView): SavedView[] {
  const next = list ? [...list.filter((item) => item.id !== view.id), view] : [view];
  return next.sort((a, b) => a.name.localeCompare(b.name));
}

/** Builds a `SavedView` from a realtime row (the API shape already matches). */
function viewFromRow(row: SavedViewRow): SavedView {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    ownerId: row.ownerId,
    name: row.name,
    filters: row.filters,
    shared: row.shared,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function handleMemberRoleChanged(queryClient: QueryClient, row: MemberRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  queryClient.setQueryData<WorkspaceMember[]>(
    workspaceQueryKeys.members(slug),
    (old) =>
      old?.map((member) =>
        member.id === row.userId ? { ...member, role: row.role } : member,
      ),
  );

  if (row.userId === getCurrentUserId(queryClient)) {
    queryClient.setQueryData<WorkspaceSummary[]>(
      workspaceQueryKeys.list,
      (old) =>
        old?.map((workspace) =>
          workspace.id === row.workspaceId
            ? { ...workspace, role: row.role }
            : workspace,
        ),
    );
    queryClient.invalidateQueries({
      queryKey: workspaceQueryKeys.detail(slug),
      exact: true,
    });
  }
}

function handleMemberRemoved(queryClient: QueryClient, row: MemberRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;

  if (row.userId === getCurrentUserId(queryClient)) {
    // The workspace list is invalidated (not pruned) so the sidebar's query
    // refetch drops it asynchronously; the navigation guard reads the cached
    // name for its toast in the same event tick.
    queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.list });
    clearWorkspaceCaches(queryClient, slug);
    return;
  }

  queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.members(slug) });
  queryClient.invalidateQueries({
    queryKey: workspaceQueryKeys.detail(slug),
    exact: true,
  });
}

function handleWorkspaceCreated(queryClient: QueryClient): void {
  // Targeted to the creator only; their create mutation already invalidated the
  // list, and the subscription effect picks the new workspace up on refetch.
  queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.list });
}

function handleWorkspaceUpdated(queryClient: QueryClient, row: WorkspaceRow): void {
  const oldSlug = resolveSlug(queryClient, row.id);
  if (!oldSlug) return;

  const nextList = (old: WorkspaceSummary[] | undefined) =>
    old?.map((workspace) =>
      workspace.id === row.id
        ? { ...workspace, name: row.name, slug: row.slug }
        : workspace,
    );

  if (row.slug !== oldSlug) {
    // The slug is the URL + cache identifier: drop the old subtree and re-key.
    clearWorkspaceCaches(queryClient, oldSlug);
    queryClient.setQueryData(workspaceQueryKeys.list, nextList);
    queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.list });
    return;
  }

  queryClient.setQueryData(workspaceQueryKeys.list, nextList);
  queryClient.setQueryData<WorkspaceSummary>(
    workspaceQueryKeys.detail(oldSlug),
    (old) => (old ? { ...old, name: row.name } : old),
  );
}

function handleWorkspaceDeleted(queryClient: QueryClient, row: WorkspaceRow): void {
  const slug = resolveSlug(queryClient, row.id);
  queryClient.setQueryData<WorkspaceSummary[]>(
    workspaceQueryKeys.list,
    (old) => old?.filter((workspace) => workspace.id !== row.id),
  );
  if (slug) {
    clearWorkspaceCaches(queryClient, slug);
  }
  queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.list });
}

/**
 * Applies a single realtime event to the TanStack Query cache. Called from the
 * realtime provider's event listener; intentionally does not navigate — the
 * `RealtimeGuard` (inside the router) owns URL changes.
 */
export function applyWorkspaceEvent(
  queryClient: QueryClient,
  event: WorkspaceEvent,
): void {
  switch (event.type) {
    case "issue.created":
      handleIssueCreated(queryClient, event.data);
      break;
    case "issue.updated":
      handleIssueUpdated(queryClient, event.data);
      break;
    case "issue.deleted":
      handleIssueDeleted(queryClient, event.data);
      break;
    case "issue.reordered":
      handleIssueReordered(queryClient, event.data);
      break;
    case "label.created":
      handleLabelCreated(queryClient, event.data);
      break;
    case "label.updated":
      handleLabelUpdated(queryClient, event.data);
      break;
    case "label.deleted":
      handleLabelDeleted(queryClient, event.data);
      break;
    case "sprint.created":
      handleSprintCreated(queryClient, event.data);
      break;
    case "sprint.updated":
      handleSprintUpdated(queryClient, event.data);
      break;
    case "sprint.deleted":
      handleSprintDeleted(queryClient, event.data);
      break;
    case "sprint.issue.added":
      handleSprintIssuesChanged(queryClient, event.data, event.data.sprintId);
      break;
    case "sprint.issue.removed":
      handleSprintIssuesChanged(queryClient, event.data, null);
      break;
    case "member.added":
      handleMemberAdded(queryClient, event.data);
      break;
    case "member.roleChanged":
      handleMemberRoleChanged(queryClient, event.data);
      break;
    case "member.removed":
      handleMemberRemoved(queryClient, event.data);
      break;
    case "comment.created":
      handleCommentCreated(queryClient, event.data);
      break;
    case "comment.updated":
      handleCommentUpdated(queryClient, event.data);
      break;
    case "comment.deleted":
      handleCommentDeleted(queryClient, event.data);
      break;
    case "notification.created":
      handleNotificationCreated(queryClient);
      break;
    case "template.created":
      handleTemplateCreated(queryClient, event.data);
      break;
    case "template.updated":
      handleTemplateUpdated(queryClient, event.data);
      break;
    case "template.deleted":
      handleTemplateDeleted(queryClient, event.data);
      break;
    case "template.applied":
      handleTemplateApplied(queryClient, event.data);
      break;
    case "issue.link.added":
      handleIssueLinkAdded(queryClient, event.data);
      break;
    case "issue.link.removed":
      handleIssueLinkRemoved(queryClient, event.data);
      break;
    case "issue.unblocked":
      handleIssueUnblocked(queryClient, event.data);
      break;
    case "view.created":
      handleViewCreated(queryClient, event.data);
      break;
    case "view.updated":
      handleViewUpdated(queryClient, event.data);
      break;
    case "view.deleted":
      handleViewDeleted(queryClient, event.data);
      break;
    case "workspace.created":
      handleWorkspaceCreated(queryClient);
      break;
    case "workspace.updated":
      handleWorkspaceUpdated(queryClient, event.data);
      break;
    case "workspace.deleted":
      handleWorkspaceDeleted(queryClient, event.data);
      break;
  }
}
