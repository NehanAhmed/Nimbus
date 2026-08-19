export const workspaceQueryKeys = {
  /** The list of workspaces the current user belongs to; holds `WorkspaceSummary[]`. */
  list: ["workspaces"] as const,
  /** A single workspace (keyed by its slug); holds `WorkspaceDetail`. */
  detail: (workspaceSlug: string) => ["workspaces", workspaceSlug] as const,
  /** A workspace's member list; holds `WorkspaceMember[]`. */
  members: (workspaceSlug: string) =>
    ["workspaces", workspaceSlug, "members"] as const,
  /** A workspace's pending invites; holds `WorkspaceInvite[]`. */
  invites: (workspaceSlug: string) =>
    ["workspaces", workspaceSlug, "invites"] as const,
  /** A workspace's admin-gated audit trail; holds `WorkspaceAuditListResponse`. */
  audit: (workspaceSlug: string) =>
    ["workspaces", workspaceSlug, "audit"] as const,
};
