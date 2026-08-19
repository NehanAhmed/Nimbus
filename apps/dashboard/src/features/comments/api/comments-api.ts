import {
  createCommentSchema,
  updateCommentSchema,
} from "@nimbus/types/schemas/comment.js";
import { apiFetch } from "../../../lib/api";
import type { Paginated } from "../../issues/api/issues-api";

/**
 * A comment row as returned by the comment endpoints. The nested `author`
 * mirrors the backend's `selectCommentAuthor` join, so the thread never needs
 * a separate member lookup to render names.
 */
export interface IssueComment {
  id: string;
  issueId: string;
  authorId: string;
  body: string;
  parentCommentId: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string; avatarUrl: string | null };
}

/** Input to `POST .../comments`, validated against the shared schema. */
export interface CreateCommentInput {
  body: string;
  parentCommentId?: string | null;
}

/** Input to `PATCH .../comments/:commentId`, validated against the shared schema. */
export interface UpdateCommentInput {
  body: string;
}

/** `GET .../issues/:issueId/comments` — oldest first so threads read top-down. */
export function fetchIssueComments(
  workspaceRef: string,
  issueId: string,
  filters: { limit?: number; offset?: number } = {},
): Promise<Paginated<IssueComment>> {
  return apiFetch<Paginated<IssueComment>>(
    `/workspace/${workspaceRef}/issues/${issueId}/comments${buildCommentQueryString(filters)}`,
  );
}

/** `POST .../issues/:issueId/comments` — creates a comment or reply. */
export function createIssueComment(
  workspaceRef: string,
  issueId: string,
  input: CreateCommentInput,
): Promise<IssueComment> {
  const parsed = createCommentSchema.parse(input);
  return apiFetch<IssueComment>(
    `/workspace/${workspaceRef}/issues/${issueId}/comments`,
    {
      method: "POST",
      body: JSON.stringify(parsed),
    },
  );
}

/** `PATCH .../comments/:commentId` — updates a comment's body. */
export function updateIssueComment(
  workspaceRef: string,
  issueId: string,
  commentId: string,
  input: UpdateCommentInput,
): Promise<IssueComment> {
  const parsed = updateCommentSchema.parse(input);
  return apiFetch<IssueComment>(
    `/workspace/${workspaceRef}/issues/${issueId}/comments/${commentId}`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed),
    },
  );
}

/** `DELETE .../comments/:commentId` — deletes a comment and its replies. */
export function deleteIssueComment(
  workspaceRef: string,
  issueId: string,
  commentId: string,
): Promise<IssueComment & { deletedCommentIds: string[] }> {
  return apiFetch<IssueComment & { deletedCommentIds: string[] }>(
    `/workspace/${workspaceRef}/issues/${issueId}/comments/${commentId}`,
    { method: "DELETE" },
  );
}

/** Builds a query string so equal filter objects produce equal URLs. */
function buildCommentQueryString(
  filters: { limit?: number; offset?: number },
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined) continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
