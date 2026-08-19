export const viewQueryKeys = {
  /** A workspace's saved views; holds `SavedView[]`. */
  list: (workspaceSlug: string) =>
    ["workspaces", workspaceSlug, "views"] as const,
};