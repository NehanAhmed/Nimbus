import { useCallback, useEffect, useRef, useState } from "react";
import type { DragEndEvent, DragOverEvent } from "@dnd-kit/core";
import type { IssueStatus } from "@nimbus/types/constants.js";
import { ISSUE_STATUSES } from "@nimbus/types/constants.js";
import type { IssueSummary } from "../api/issues-api";

/**
 * Ordered issue ids per status column, plus a lookup map for the issues
 * themselves. This is the single place that owns board ordering.
 *
 * Columns seed from the server's persisted ordering (status → `position` →
 * `createdAt`) and re-sync from server data whenever the issue list changes
 * and no drag is active. While a drag is in progress the local columns are the
 * source of truth; the caller persists the final order on drop.
 */
export type BoardColumns = Record<IssueStatus, string[]>;

interface BoardColumnMove {
  /** The container the active issue was in when the drag started. */
  from: IssueStatus;
  /** The container the active issue landed in. */
  to: IssueStatus;
  /** Whether the drop moved the issue across columns. */
  statusChanged: boolean;
  /**
   * The full desired order of issue ids in the destination column after the
   * drop. The caller persists it via the reorder endpoint so ordering (not
   * just status) survives a reload.
   */
  orderedIds: string[];
}

/** A drag over/end event narrowed to the fields used for ordering math. */
type DragEventLike = DragOverEvent | DragEndEvent;

/** Seeds the ordered column arrays from a flattened issue list. */
function buildColumns(issues: IssueSummary[]): BoardColumns {
  const grouped: BoardColumns = {
    todo: [],
    in_progress: [],
    in_review: [],
    done: [],
  };
  for (const issue of issues) {
    grouped[issue.status].push(issue.id);
  }
  return grouped;
}

/** Seeds the id → issue lookup from a flattened issue list. */
function buildIssueMap(issues: IssueSummary[]): Map<string, IssueSummary> {
  return new Map(issues.map((issue) => [issue.id, issue]));
}

/** Resolves which column owns an id (a column id or an issue id). */
function findContainer(
  columns: BoardColumns,
  id: string,
): IssueStatus | null {
  if (id in columns) return id as IssueStatus;
  for (const status of ISSUE_STATUSES) {
    if (columns[status].includes(id)) return status;
  }
  return null;
}

/** Moves `activeId` out of `activeContainer` into `overContainer` at `index`. */
function moveItem(
  columns: BoardColumns,
  activeId: string,
  activeContainer: IssueStatus,
  overContainer: IssueStatus,
  index: number,
): BoardColumns {
  const activeList = columns[activeContainer].filter((id) => id !== activeId);
  const overList = columns[overContainer].filter((id) => id !== activeId);
  return {
    ...columns,
    [activeContainer]: activeList,
    [overContainer]: [
      ...overList.slice(0, index),
      activeId,
      ...overList.slice(index),
    ],
  };
}

/**
 * Computes the insertion index for the active issue relative to `over`. When
 * the pointer is past the midpoint of the over item the drop goes below it,
 * mirroring how dnd-kit's sortable strategy displaces its siblings. The index
 * is resolved against the target list *without* the active id, so a drop
 * within the source column isn't shifted by the card's own removal.
 */
function resolveDropIndex(
  columns: BoardColumns,
  activeId: string,
  overContainer: IssueStatus,
  event: DragEventLike,
): number {
  const over = event.over;
  if (!over) return columns[overContainer].length;
  if (over.id in columns) return columns[overContainer].length;

  const overList = columns[overContainer].filter((id) => id !== activeId);
  const overIndex = overList.indexOf(String(over.id));
  if (overIndex < 0) return overList.length;

  const translated = event.active.rect.current.translated;
  const belowOver =
    translated !== null
      ? translated.top > over.rect.top + over.rect.height
      : false;
  return overIndex + (belowOver ? 1 : 0);
}

/**
 * Owns the board's per-column issue ordering and guards against server
 * refetches clobbering an in-progress drag. The caller persists the drop — a
 * cross-column move becomes a status change, an intra-column reorder a
 * position change — and `reset()` restores columns to server truth on cancel
 * or failure.
 */
export function useBoardColumns(issues: IssueSummary[]) {
  const [columns, setColumns] = useState<BoardColumns>(() =>
    buildColumns(issues),
  );
  const [issueById, setIssueById] = useState(() => buildIssueMap(issues));

  const interactingRef = useRef(false);
  const issuesRef = useRef(issues);
  issuesRef.current = issues;

  /** The column the active issue was in when the drag started. Because
   *  `handleDragOver` already moves the card across columns in local state,
   *  this origin is the only reliable way to detect a status change at drop. */
  const dragStartContainerRef = useRef<IssueStatus | null>(null);

  const columnsRef = useRef(columns);
  columnsRef.current = columns;

  useEffect(() => {
    if (interactingRef.current) return;
    setColumns(buildColumns(issues));
    setIssueById(buildIssueMap(issues));
  }, [issues]);

  /** Locks re-sync while a drag is active so refetches can't reorder under the pointer. */
  const beginDrag = useCallback((activeId: string) => {
    interactingRef.current = true;
    dragStartContainerRef.current =
      findContainer(columnsRef.current, activeId) ?? null;
  }, []);

  /** Unlocks re-sync. The mutation (if any) has already patched the cache by now. */
  const endDrag = useCallback(() => {
    interactingRef.current = false;
  }, []);

  /** Live re-order while dragging over another column (intra-column handled on drop). */
  const handleDragOver = useCallback((activeId: string, event: DragOverEvent) => {
    const over = event.over;
    if (!over) return;
    const prev = columnsRef.current;
    const activeContainer = findContainer(prev, activeId);
    const overContainer = findContainer(prev, String(over.id));
    if (!activeContainer || !overContainer || activeContainer === overContainer) {
      return;
    }
    const index = resolveDropIndex(prev, activeId, overContainer, event);
    const next = moveItem(prev, activeId, activeContainer, overContainer, index);
    columnsRef.current = next;
    setColumns(next);
  }, []);

  /**
   * Final placement on drop. Returns the origin container (captured at drag
   * start) and the container the issue actually ended up in, so the caller can
   * persist a status change when the two differ. The card's live position
   * during the drag is whatever `handleDragOver` left it at; this re-resolves
   * the exact slot against the final over item (a drop onto the card's own
   * slot is a no-op).
   */
  const handleDragEnd = useCallback(
    (activeId: string, event: DragEndEvent): BoardColumnMove | null => {
      const over = event.over;
      const prev = columnsRef.current;
      const from = dragStartContainerRef.current ?? findContainer(prev, activeId);
      if (!from) return null;

      const to =
        findContainer(prev, activeId) ??
        (over ? findContainer(prev, String(over.id)) : null);
      if (!to) {
        return {
          from,
          to: from,
          statusChanged: false,
          orderedIds: [...columnsRef.current[from]],
        };
      }

      if (over && String(over.id) !== activeId) {
        const index = resolveDropIndex(prev, activeId, to, event);
        const next = moveItem(prev, activeId, to, to, index);
        columnsRef.current = next;
        setColumns(next);
      }

      return {
        from,
        to,
        statusChanged: from !== to,
        orderedIds: [...columnsRef.current[to]],
      };
    },
    [],
  );

  /** Restores columns to server truth (used on drag cancel / error). */
  const reset = useCallback(() => {
    interactingRef.current = false;
    setColumns(buildColumns(issuesRef.current));
    setIssueById(buildIssueMap(issuesRef.current));
  }, []);

  return {
    columns,
    issueById,
    beginDrag,
    endDrag,
    handleDragOver,
    handleDragEnd,
    reset,
  };
}
