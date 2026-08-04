import { cn } from "@nimbus/ui/lib/utils";
import type { KanbanIssue } from "./data";
import { Avatar } from "./avatar";

export function IssueCard({
  issue,
  className,
}: {
  issue: KanbanIssue;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-md border border-hairline bg-card px-2.5 py-2",
        className
      )}
    >
      <p className="font-sans text-[12.5px] font-medium leading-[1.4] text-ink">
        {issue.title}
      </p>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-hidden">
          <span className="shrink-0 font-sans text-[10.5px] text-ink-faint">
            {issue.id}
          </span>
          <span
            className={cn(
              "flex h-[14px] shrink-0 items-center gap-1 rounded-full px-1.5",
              issue.tagColor
            )}
          >
            <span className="font-sans text-[9.5px] font-medium text-ink-secondary">
              {issue.tag}
            </span>
          </span>
        </div>
        <Avatar initials={issue.assignee} size={18} className="shrink-0" />
      </div>
    </div>
  );
}
