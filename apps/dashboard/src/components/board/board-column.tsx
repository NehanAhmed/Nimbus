import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { IssueStatus } from "@nimbus/types/constants.js";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GaugeIcon, PlusIcon } from "lucide-react";
import type { IssueSummary } from "../../features/issues/api/issues-api";
import { StatusBadge, statusLabel } from "../issues/status-badge";
import { DraggableIssueCard } from "./draggable-issue-card";

interface BoardColumnProps {
  status: IssueStatus;
  issueIds: string[];
  issuesById: ReadonlyMap<string, IssueSummary>;
  workspaceSlug: string;
  memberNameById: Map<string, string>;
  memberAvatarById: Map<string, string | null>;
  onAdd: () => void;
  /** Marks cards as selected in bulk mode and shows their checkboxes. */
  selectedIds?: ReadonlySet<string>;
  /** Enables bulk selection; clicking a checkbox toggles without navigating. */
  onToggleSelect?: (issueId: string) => void;
}

/**
 * A kanban column: a droppable that also hosts a `SortableContext` of issue
 * cards. Making the whole column droppable means empty columns (and the space
 * between cards) still accept drops.
 */
export function BoardColumn({
  status,
  issueIds,
  issuesById,
  workspaceSlug,
  memberNameById,
  memberAvatarById,
  onAdd,
  selectedIds,
  onToggleSelect,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { type: "column", status },
  });

  const estimateTotal = issueIds.reduce((total, issueId) => {
    const estimate = issuesById.get(issueId)?.estimate;
    return estimate === null || estimate === undefined ? total : total + estimate;
  }, 0);

  return (
    <section
      ref={setNodeRef}
      aria-label={`${statusLabel(status)} column`}
      className={cn(
        "-m-1 flex min-w-0 flex-col gap-3 rounded-lg p-1 transition-colors",
        isOver && "bg-canvas-soft ring-1 ring-primary/30",
      )}
    >
      <div className="flex items-center justify-between px-1">
        <StatusBadge status={status} />
        <div className="flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
          {estimateTotal > 0 && (
            <span
              className="flex items-center gap-1"
              aria-label={`${estimateTotal} points estimated`}
            >
              <GaugeIcon className="size-3.5" aria-hidden="true" />
              {estimateTotal}
            </span>
          )}
          <span>{issueIds.length}</span>
        </div>
      </div>
      <SortableContext items={issueIds} strategy={verticalListSortingStrategy}>
        {issueIds.length === 0 ? (
          <div className="rounded-lg border border-dashed border-hairline px-4 py-8 text-center text-sm text-muted-foreground">
            Nothing here yet.
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {issueIds.map((issueId) => {
              const issue = issuesById.get(issueId);
              if (!issue) return null;
              return (
                <li key={issueId}>
                  <DraggableIssueCard
                    issue={issue}
                    workspaceSlug={workspaceSlug}
                    assigneeName={
                      issue.assigneeId
                        ? memberNameById.get(issue.assigneeId)
                        : undefined
                    }
                    assigneeAvatarUrl={
                      issue.assigneeId
                        ? memberAvatarById.get(issue.assigneeId) ?? null
                        : undefined
                    }
                    selected={selectedIds?.has(issue.id)}
                    onToggleSelect={onToggleSelect}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </SortableContext>
      <Button
        variant="ghost"
        size="sm"
        className="justify-start"
        onClick={onAdd}
      >
        <PlusIcon className="size-4" aria-hidden="true" />
        Add issue
      </Button>
    </section>
  );
}
