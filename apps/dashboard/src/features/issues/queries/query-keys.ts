import type { IssueFilters } from "../api/issues-api";
import { serializeIssueFilters } from "../api/issues-api";

export const issueQueryKeys = {
  /**
   * A workspace's issue list for a given filter set; holds `Paginated<IssueSummary>`.
   * The filter set is serialized deterministically so the cache key always matches
   * the URL that produced the data.
   */
  list: (workspaceSlug: string, filters: IssueFilters = {}) =>
    [
      "workspaces",
      workspaceSlug,
      "issues",
      serializeIssueFilters(filters),
    ] as const,
  /** A single issue; holds `IssueDetail`. */
  detail: (workspaceSlug: string, issueId: string) =>
    ["workspaces", workspaceSlug, "issues", issueId] as const,
  /** An issue's activity feed; holds `Paginated<IssueActivityEntry>`. */
  activity: (workspaceSlug: string, issueId: string) =>
    ["workspaces", workspaceSlug, "issues", issueId, "activity"] as const,
  /** An issue's dependency links; holds `IssueLinkGroups`. */
  links: (workspaceSlug: string, issueId: string) =>
    ["workspaces", workspaceSlug, "issues", issueId, "links"] as const,
};
