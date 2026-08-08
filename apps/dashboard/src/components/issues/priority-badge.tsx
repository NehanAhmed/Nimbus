import type { IssuePriority } from "@nimbus/types/constants.js";
import { Badge } from "@/components/ui/badge";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpIcon,
  EqualIcon,
  MinusIcon,
} from "lucide-react";

const PRIORITY_META: Record<
  IssuePriority,
  { label: string; icon: typeof MinusIcon; className: string }
> = {
  none: { label: "None", icon: MinusIcon, className: "text-muted-foreground" },
  low: { label: "Low", icon: ArrowDownIcon, className: "" },
  medium: { label: "Medium", icon: EqualIcon, className: "" },
  high: { label: "High", icon: ArrowUpIcon, className: "text-primary" },
  urgent: {
    label: "Urgent",
    icon: ChevronsUpIcon,
    className: "text-destructive",
  },
};

/** Humanized display label for an issue priority. */
export function priorityLabel(priority: IssuePriority): string {
  return PRIORITY_META[priority].label;
}

/** Small themed pill for an issue's priority, colored only with theme tokens. */
export function PriorityBadge({ priority }: { priority: IssuePriority }) {
  const meta = PRIORITY_META[priority];
  const Icon = meta.icon;
  return (
    <Badge
      variant="outline"
      className="gap-1.5 font-normal text-muted-foreground"
    >
      <Icon className={`size-3 ${meta.className}`} aria-hidden="true" />
      {meta.label}
    </Badge>
  );
}
