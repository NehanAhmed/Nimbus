export const sprintQueryKeys = {
  /** All sprints for a workspace; holds `Sprint[]`. */
  list: (workspaceSlug: string) =>
    ["workspaces", workspaceSlug, "sprints"] as const,
};