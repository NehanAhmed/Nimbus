import type { IssueStatus } from "@nimbus/types/constants.js";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2Icon,
  CircleDashedIcon,
  CircleIcon,
  EyeIcon,
} from "lucide-react";

const STATUS_META: Record<
  IssueStatus,
  { label: string; icon: typeof CircleIcon; className: string }
> = {
  todo: { label: "To do", icon: CircleIcon, className: "" },
  in_progress: {
    label: "In progress",
    icon: CircleDashedIcon,
    className: "text-primary",
  },
  in_review: { label: "In review", icon: EyeIcon, className: "" },
  done: {
    label: "Done",
    icon: CheckCircle2Icon,
    className: "text-primary",
  },
};

/** Humanized display label for an issue status. */
export function statusLabel(status: IssueStatus): string {
  return STATUS_META[status].label;
}

/** Small themed pill for an issue's status, colored only with theme tokens. */
export function StatusBadge({ status }: { status: IssueStatus }) {
  const meta = STATUS_META[status];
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
