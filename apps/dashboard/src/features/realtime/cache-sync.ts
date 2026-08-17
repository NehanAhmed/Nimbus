import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { UserResponse } from "@nimbus/types/types/auth.js";
import { authQueryKeys } from "../auth/queries/query-keys";
import { workspaceQueryKeys } from "../workspaces/queries/query-keys";
import { issueQueryKeys } from "../issues/queries/query-keys";
import { labelQueryKeys } from "../labels/queries/query-keys";
import type { WorkspaceSummary } from "../workspaces/api/workspaces-api";
import type { WorkspaceMember } from "../workspaces/api/members-api";
import type { WorkspaceLabel } from "../labels/api/labels-api";
import type {
  IssueDetail,
  IssueLabel,
  IssueSummary,
  Paginated,
} from "../issues/api/issues-api";
import type {
  IssueRow,
  IssueReorderRow,
  LabelRow,
  MemberRow,
  WorkspaceEvent,
  WorkspaceRow,
  CommentRow,
} from "./event-types";
import type { IssueComment } from "../comments/api/comments-api";
import { commentQueryKeys } from "../comments/queries/query-keys";
import { notificationQueryKeys } from "../notifications/queries/query-keys";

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

function patchIssueSummary(issue: IssueSummary, row: IssueRow): IssueSummary {
  return {
    ...issue,
    number: row.number,
    position: row.position,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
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

function handleIssueCreated(queryClient: QueryClient, row: IssueRow): void {
  const slug = resolveSlug(queryClient, row.workspaceId);
  if (!slug) return;
  // A new issue may match any active filter set; refetch so it lands in the
  // right columns. The payload carries no labels, so there is nothing safe to
  // optimistically insert.
  invalidateIssueQueries(queryClient, slug);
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
    author: row.author ?? { id: row.authorId, name: "Unknown" },
  };
}

function handleNotificationCreated(queryClient: QueryClient): void {
  // Notifications are targeted at the current user and carry no issue/workspace
  // join, so refetch the feed (both "all" and "unread" caches share the badge
  // count). A new unread item also bumps the bell's badge.
  queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list() });
  queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(true) });
}

function handleMemberAdded(queryClient: QueryClient, row: MemberRow): void {  const slug = resolveSlug(queryClient, row.workspaceId);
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
