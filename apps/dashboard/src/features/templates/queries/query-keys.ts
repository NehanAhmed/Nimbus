export const templateQueryKeys = {
  /** A workspace's template list; holds `IssueTemplate[]`. */
  list: (workspaceSlug: string) =>
    ["workspaces", workspaceSlug, "templates"] as const,
};