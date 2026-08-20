/** Query key factory for analytics, keyed by workspace slug. */
export const analyticsQueryKeys = {
  detail: (workspaceSlug: string) => ["analytics", workspaceSlug] as const,
};
