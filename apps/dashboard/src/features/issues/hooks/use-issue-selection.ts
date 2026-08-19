import { useCallback, useState } from "react";

/**
 * Selection state for the board's bulk-ops bar (roadmap #11). Tracks a set of
 * issue ids, toggling membership immutably so renders only fire on actual
 * changes.
 */
export function useIssueSelection() {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const toggleIssue = useCallback((issueId: string) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(issueId)) {
        next.delete(issueId);
      } else {
        next.add(issueId);
      }
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const selectOnly = useCallback((issueIds: string[]) => {
    setSelectedIds(new Set(issueIds));
  }, []);

  return { selectedIds, toggleIssue, clearSelection, selectOnly };
}
