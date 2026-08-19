import { Link } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import type { IssuePriority } from "@nimbus/types/constants.js";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarIcon,
  ChevronsUpIcon,
  EqualIcon,
  GaugeIcon,
  LockIcon,
  MinusIcon,
} from "lucide-react";
import type { IssueSummary } from "../../features/issues/api/issues-api";
import { formatIssueKey } from "../../lib/format";
import { formatDay, isIssueOverdue } from "../../lib/dates";
import { LabelBadge } from "../labels/label-badge";
import { typeLabel } from "./type-badge";

const PRIORITY_ICON: Record<IssuePriority, typeof MinusIcon> = {
  none: MinusIcon,
  low: ArrowDownIcon,
  medium: EqualIcon,
  high: ArrowUpIcon,
  urgent: ChevronsUpIcon,
};

const PRIORITY_CLASS: Record<IssuePriority, string> = {
  none: "text-muted-foreground",
  low: "text-muted-foreground",
  medium: "text-muted-foreground",
  high: "text-primary",
  urgent: "text-destructive",
};

interface IssueCardProps {
  workspaceSlug: string;
  issue: IssueSummary;
  /** Optional assignee display name, resolved by the caller from the members list. */
  assigneeName?: string;
  /** Optional assignee avatar URL; renders only when `assigneeName` is also set. */
  assigneeAvatarUrl?: string | null;
  /** Marks the card as selected in bulk mode; shows the checkbox affordance. */
  selected?: boolean;
  /** Enables bulk selection; clicking toggles the issue without navigating. */
  onToggleSelect?: (issueId: string) => void;
}

interface IssueCardContentProps {
  issue: IssueSummary;
  /** Optional assignee display name, resolved by the caller from the members list. */
  assigneeName?: string;
  /** Optional assignee avatar URL; renders only when `assigneeName` is also set. */
  assigneeAvatarUrl?: string | null;
  /** Extra classes merged onto the card chrome (e.g. a lifted shadow for the drag ghost). */
  className?: string;
  /** Marks the card as selected in bulk mode. */
  selected?: boolean;
}

/**
 * The presentational card body, shared by the board card and the drag overlay
 * ghost. Keeping one component means the lifted copy always matches the
 * in-place card.
 */
export function IssueCardContent({
  issue,
  assigneeName,
  assigneeAvatarUrl,
  className,
  selected,
}: IssueCardContentProps) {
  const PriorityIcon = PRIORITY_ICON[issue.priority];

  return (
    <Card
      className={cn(
        "border-hairline shadow-soft",
        selected && "border-primary ring-1 ring-primary/40",
        className,
      )}
    >
      <CardContent className="relative flex flex-col gap-2 p-3.5">
        <p className="text-xs font-medium tabular-nums text-muted-foreground">
          {formatIssueKey(issue.number)}
          {issue.blocked && (
            <span className="ml-2 inline-flex items-center gap-1 text-destructive">
              <LockIcon className="size-3" aria-hidden="true" />
              Blocked
            </span>
          )}
        </p>
        <p className="line-clamp-2 text-sm font-medium">{issue.title}</p>
        {issue.labels.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {issue.labels.slice(0, 4).map((label) => (
              <LabelBadge
                key={label.id}
                name={label.name}
                color={label.color}
              />
            ))}
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className="text-xs font-medium text-muted-foreground"
              aria-label={`Type ${typeLabel(issue.type)}`}
            >
              {typeLabel(issue.type)}
            </span>
            <Badge
              variant="outline"
              className="gap-1 px-1.5 font-normal text-muted-foreground"
              aria-label={`Priority ${issue.priority}`}
            >
              <PriorityIcon
                className={`size-3 ${PRIORITY_CLASS[issue.priority]}`}
                aria-hidden="true"
              />
            </Badge>
            {issue.dueDate && (
              <Badge
                variant="outline"
                className={cn(
                  "gap-1 px-1.5 font-normal",
                  isIssueOverdue(issue.dueDate, issue.status)
                    ? "border-destructive/40 text-destructive"
                    : "text-muted-foreground",
                )}
                aria-label={
                  isIssueOverdue(issue.dueDate, issue.status)
                    ? "Overdue"
                    : "Due"
                }
              >
                <CalendarIcon
                  className={cn(
                    "size-3",
                    isIssueOverdue(issue.dueDate, issue.status) &&
                      "text-destructive",
                  )}
                  aria-hidden="true"
                />
                {formatDay(issue.dueDate)}
              </Badge>
            )}
          </div>
          {issue.estimate !== null && (
            <Badge
              variant="outline"
              className="gap-1 px-1.5 font-normal text-muted-foreground"
              aria-label="Estimate"
            >
              <GaugeIcon className="size-3" aria-hidden="true" />
              {issue.estimate}
            </Badge>
          )}
          {assigneeName ? (
            <Avatar size="sm">
              {assigneeAvatarUrl && (
                <AvatarImage src={assigneeAvatarUrl} alt={assigneeName} />
              )}
              <AvatarFallback>{initials(assigneeName)}</AvatarFallback>
            </Avatar>
          ) : (
            <span className="size-6" aria-hidden="true" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/** A clickable board card linking to an issue's detail page. */
export function IssueCard({
  workspaceSlug,
  issue,
  assigneeName,
  assigneeAvatarUrl,
  selected,
  onToggleSelect,
}: IssueCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      className="relative"
    >
      <Link
        to={`/workspaces/${workspaceSlug}/issues/${issue.id}`}
        className="block rounded-lg outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IssueCardContent
          issue={issue}
          assigneeName={assigneeName}
          assigneeAvatarUrl={assigneeAvatarUrl}
          selected={selected}
          className="transition-shadow hover:shadow-elevated"
        />
      </Link>
      {onToggleSelect && (
        <Checkbox
          aria-label={`Select issue ${formatIssueKey(issue.number)}`}
          checked={selected ?? false}
          onCheckedChange={() => onToggleSelect(issue.id)}
          className="absolute top-3 right-3 z-10"
        />
      )}
    </motion.div>
  );
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
