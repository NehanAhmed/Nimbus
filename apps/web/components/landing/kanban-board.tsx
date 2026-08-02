import { KANBAN } from "./data";
import { IssueCard } from "./issue-card";

export function KanbanBoard() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-board shadow-[0_2px_12px_rgba(14,15,12,0.06)]">
      <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-[10px]">
        <div className="flex gap-1.5">
          {["#f87171", "#fbbf24", "#4ade80"].map((color) => (
            <span
              key={color}
              style={{ background: color }}
              className="block size-2.5 rounded-full"
            />
          ))}
        </div>
        <span className="ml-1 font-sans text-xs text-ink-muted">
          Nimbus · Atlas workspace · Sprint 12
        </span>
      </div>
      <div className="grid grid-cols-4 divide-x divide-border overflow-x-auto">
        {KANBAN.map((col) => (
          <div key={col.id} className="min-w-[170px] px-2.5 py-3">
            <div className="mb-2.5 flex items-center gap-1.5">
              <span
                style={{ background: col.color }}
                className="block size-2 rounded-full"
              />
              <span className="font-sans text-xs font-semibold text-ink-mid">
                {col.label}
              </span>
              <span className="ml-auto font-sans text-[11px] text-ink-muted">
                {col.issues.length}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {col.issues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
