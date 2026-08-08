export const labelQueryKeys = {
  /** A workspace's label list; holds `WorkspaceLabel[]`. */
  list: (workspaceSlug: string) =>
    ["workspaces", workspaceSlug, "labels"] as const,
};
