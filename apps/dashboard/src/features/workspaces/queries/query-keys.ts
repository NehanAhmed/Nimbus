export const workspaceQueryKeys = {
  /** The list of workspaces the current user belongs to; holds `WorkspaceSummary[]`. */
  list: ["workspaces"] as const,
  /** A single workspace (keyed by its slug); holds `WorkspaceDetail`. */
  detail: (workspaceSlug: string) => ["workspaces", workspaceSlug] as const,
};
