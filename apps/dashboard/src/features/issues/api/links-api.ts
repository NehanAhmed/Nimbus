import type { IssuePriority, IssueStatus, IssueType } from "@nimbus/types/constants.js";
import { createIssueLinkSchema } from "@nimbus/types/schemas/issue-link.js";
import { apiFetch } from "../../../lib/api";

/** A minimal summary of the issue on the other end of a link. */
export interface LinkIssueSummary {
  id: string;
  number: number;
  title: string;
  status: IssueStatus;
  priority: IssuePriority;
  type: IssueType;
}

/** A single link entry as returned by the grouped links endpoint. */
export interface IssueLinkEntry {
  /** The `issue_links` row id, used to delete this specific link. */
  linkId: string;
  createdAt: string;
  createdById: string;
  issue: LinkIssueSummary | null;
}

/**
 * The grouped link response for an issue. `blockedBy` are the issues blocking
 * it; `blocks` are the issues it blocks; `related`/`duplicates` union both
 * directions.
 */
export interface IssueLinkGroups {
  blockedBy: IssueLinkEntry[];
  blocks: IssueLinkEntry[];
  related: IssueLinkEntry[];
  duplicates: IssueLinkEntry[];
}

export interface CreateIssueLinkInput {
  targetIssueId: string;
  /** `blocked_by` is accepted and normalized server-side into a reversed `blocks` row. */
  type: "blocked_by" | "blocks" | "related" | "duplicates";
}

/** `GET /workspace/:ref/issues/:issueRef/links` — grouped link entries. */
export function fetchIssueLinks(
  workspaceRef: string,
  issueRef: string,
): Promise<IssueLinkGroups> {
  return apiFetch<IssueLinkGroups>(
    `/workspace/${workspaceRef}/issues/${issueRef}/links`,
  );
}

/** `POST /workspace/:ref/issues/:issueRef/links` — creates a link. */
export function createIssueLink(
  workspaceRef: string,
  issueRef: string,
  input: CreateIssueLinkInput,
): Promise<unknown> {
  const parsed = createIssueLinkSchema.parse(input);
  return apiFetch(`/workspace/${workspaceRef}/issues/${issueRef}/links`, {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}

/** `DELETE /workspace/:ref/issues/:issueRef/links/:linkId` — removes a link. */
export function deleteIssueLink(
  workspaceRef: string,
  issueRef: string,
  linkId: string,
): Promise<unknown> {
  return apiFetch(
    `/workspace/${workspaceRef}/issues/${issueRef}/links/${linkId}`,
    {
      method: "DELETE",
    },
  );
}