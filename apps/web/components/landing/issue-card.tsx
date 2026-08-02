import type { KanbanIssue } from "./data";
import { Avatar } from "./avatar";
import { Tag } from "./tag";

export function IssueCard({ issue }: { issue: KanbanIssue }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
      <p className="m-0 font-sans text-[13px] font-medium leading-[1.4] text-ink">
        {issue.title}
      </p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="font-sans text-[11px] text-ink-muted">{issue.id}</span>
          <Tag label={issue.tag} color={issue.tagColor} />
        </div>
        <Avatar initials={issue.assignee} size={20} />
      </div>
    </div>
  );
}
