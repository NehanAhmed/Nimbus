import type { CSSProperties } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { IssueSummary } from "../../features/issues/api/issues-api";
import { IssueCard } from "../issues/issue-card";

interface DraggableIssueCardProps {
  issue: IssueSummary;
  workspaceSlug: string;
  assigneeName?: string;
  assigneeAvatarUrl?: string | null;
  /** Marks the card as selected in bulk mode; shows the checkbox affordance. */
  selected?: boolean;
  /** Enables bulk selection; clicking toggles the issue without navigating. */
  onToggleSelect?: (issueId: string) => void;
}

/**
 * A board card wrapped in `useSortable`. Dragging starts only after 8px of
 * movement (set on the `PointerSensor` in the board page), so a plain click
 * still navigates to the issue detail page. While dragging, the source card
 * dims and the `DragOverlay` ghost takes its place.
 */
export function DraggableIssueCard({
  issue,
  workspaceSlug,
  assigneeName,
  assigneeAvatarUrl,
  selected,
  onToggleSelect,
}: DraggableIssueCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: issue.id,
    data: { type: "issue", issueId: issue.id },
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="touch-none rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      {...attributes}
      {...listeners}
    >
      <IssueCard
        workspaceSlug={workspaceSlug}
        issue={issue}
        assigneeName={assigneeName}
        assigneeAvatarUrl={assigneeAvatarUrl}
        selected={selected}
        onToggleSelect={onToggleSelect}
      />
    </div>
  );
}
