import { Link } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import type { IssuePriority } from "@nimbus/types/constants.js";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpIcon,
  EqualIcon,
  MinusIcon,
} from "lucide-react";
import type { IssueSummary } from "../../features/issues/api/issues-api";
import { formatIssueKey } from "../../lib/format";
import { LabelBadge } from "../labels/label-badge";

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
}

interface IssueCardContentProps {
  issue: IssueSummary;
  /** Optional assignee display name, resolved by the caller from the members list. */
  assigneeName?: string;
  /** Extra classes merged onto the card chrome (e.g. a lifted shadow for the drag ghost). */
  className?: string;
}

/**
 * The presentational card body, shared by the board card and the drag overlay
 * ghost. Keeping one component means the lifted copy always matches the
 * in-place card.
 */
export function IssueCardContent({
  issue,
  assigneeName,
  className,
}: IssueCardContentProps) {
  const PriorityIcon = PRIORITY_ICON[issue.priority];

  return (
    <Card className={cn("border-hairline shadow-soft", className)}>
      <CardContent className="flex flex-col gap-2 p-3.5">
        <p className="text-xs font-medium tabular-nums text-muted-foreground">
          {formatIssueKey(issue.number)}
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
          {assigneeName ? (
            <Avatar size="sm">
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
}: IssueCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      whileHover={reduceMotion ? undefined : { y: -2 }}
    >
      <Link
        to={`/workspaces/${workspaceSlug}/issues/${issue.id}`}
        className="block rounded-lg outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IssueCardContent
          issue={issue}
          assigneeName={assigneeName}
          className="transition-shadow hover:shadow-elevated"
        />
      </Link>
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
