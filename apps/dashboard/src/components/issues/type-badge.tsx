import type { IssueType } from "@nimbus/types/constants.js";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TYPE_META: Record<IssueType, { label: string; className: string }> = {
  bug: { label: "Bug", className: "text-destructive" },
  task: { label: "Task", className: "text-muted-foreground" },
  feature: { label: "Feature", className: "text-primary" },
  epic: { label: "Epic", className: "text-foreground" },
  story: { label: "Story", className: "text-muted-foreground" },
};

/** Humanized display label for an issue type. */
export function typeLabel(type: IssueType): string {
  return TYPE_META[type].label;
}

/** Small themed pill for an issue's type, colored only with theme tokens. */
export function TypeBadge({ type }: { type: IssueType }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-normal", TYPE_META[type].className)}
    >
      {TYPE_META[type].label}
    </Badge>
  );
}
