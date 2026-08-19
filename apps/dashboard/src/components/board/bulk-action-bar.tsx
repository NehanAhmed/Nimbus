import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { IssuePriority, IssueStatus, IssueType } from "@nimbus/types/constants.js";
import { ISSUE_PRIORITIES, ISSUE_STATUSES, ISSUE_TYPES } from "@nimbus/types/constants.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2Icon, XIcon } from "lucide-react";
import type { WorkspaceLabel } from "../../features/labels/api/labels-api";
import type { Sprint } from "../../features/sprints/api/sprints-api";
import type { WorkspaceMember } from "../../features/workspaces/api/members-api";
import type { BulkIssueAction } from "../../features/issues/api/issues-api";

const NO_CHANGE = "no-change";

interface BulkActionBarProps {
  /** Total number of selected issues. */
  count: number;
  /** Whether every visible (scoped) issue is already selected. */
  allVisibleSelected: boolean;
  /** Enables "select all" for the currently visible issues. */
  onSelectAll: () => void;
  onClear: () => void;
  /** Applies a bulk action to the current selection. */
  onApply: (action: BulkIssueAction) => void;
  members: WorkspaceMember[];
  labels: WorkspaceLabel[];
  sprints: Sprint[];
  /** True while a bulk mutation is in flight (disables the controls). */
  pending: boolean;
}

/**
 * Floating action bar shown while issues are selected on the board (roadmap
 * #11). Each control applies immediately on pick and resets back to "no
 * change"; deleting requires a two-step confirmation via the alert dialog.
 * Rendered only for admin/owner members, since the bulk endpoint is gated.
 */
export function BulkActionBar({
  count,
  allVisibleSelected,
  onSelectAll,
  onClear,
  onApply,
  members,
  labels,
  sprints,
  pending,
}: BulkActionBarProps) {
  const reduceMotion = useReducedMotion();
  const [status, setStatus] = useState<IssueStatus | typeof NO_CHANGE>(
    NO_CHANGE,
  );
  const [priority, setPriority] = useState<IssuePriority | typeof NO_CHANGE>(
    NO_CHANGE,
  );
  const [type, setType] = useState<IssueType | typeof NO_CHANGE>(NO_CHANGE);
  /** Free-text estimate input; applied on submit, cleared afterwards. */
  const [estimate, setEstimate] = useState("");
  const [assignee, setAssignee] = useState<string>(NO_CHANGE);
  const [label, setLabel] = useState<string>(NO_CHANGE);
  const [sprint, setSprint] = useState<string>(NO_CHANGE);

  function pickStatus(value: string) {
    setStatus(NO_CHANGE);
    if (value === NO_CHANGE) return;
    onApply({ kind: "status", status: value as IssueStatus });
  }

  function pickPriority(value: string) {
    setPriority(NO_CHANGE);
    if (value === NO_CHANGE) return;
    onApply({ kind: "priority", priority: value as IssuePriority });
  }

  function pickType(value: string) {
    setType(NO_CHANGE);
    if (value === NO_CHANGE) return;
    onApply({ kind: "type", type: value as IssueType });
  }

  function submitEstimate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (estimate.trim() === "") return;
    onApply({ kind: "estimate", estimate: Number(estimate) });
    setEstimate("");
  }

  function pickAssignee(value: string) {
    setAssignee(NO_CHANGE);
    if (value === NO_CHANGE) return;
    onApply({ kind: "assign", assigneeId: value === "unassigned" ? null : value });
  }

  function pickLabel(value: string) {
    setLabel(NO_CHANGE);
    if (value === NO_CHANGE) return;
    onApply({ kind: "labels", labelIds: value === "clear" ? [] : [value] });
  }

  function pickSprint(value: string) {
    setSprint(NO_CHANGE);
    if (value === NO_CHANGE) return;
    onApply({ kind: "sprint", sprintId: value === "backlog" ? null : value });
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-card p-2 shadow-elevated"
      role="toolbar"
      aria-label="Bulk issue actions"
    >
      <span className="px-2 text-sm font-medium tabular-nums">
        {count} selected
      </span>

      <Button
        variant="ghost"
        size="sm"
        onClick={onSelectAll}
        disabled={pending || allVisibleSelected}
      >
        Select all
      </Button>
      <Button variant="ghost" size="sm" onClick={onClear} disabled={pending}>
        <XIcon className="size-4" aria-hidden="true" />
        Clear
      </Button>

      <span className="mx-1 hidden h-5 w-px bg-hairline sm:block" aria-hidden="true" />

      <Select value={status} onValueChange={pickStatus} disabled={pending}>
        <SelectTrigger className="w-auto min-w-32" aria-label="Set status">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_CHANGE}>No change</SelectItem>
          {ISSUE_STATUSES.map((item) => (
            <SelectItem key={item} value={item} className="capitalize">
              {item.replace("_", " ")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={priority} onValueChange={pickPriority} disabled={pending}>
        <SelectTrigger className="w-auto min-w-32" aria-label="Set priority">
          <SelectValue placeholder="Priority" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_CHANGE}>No change</SelectItem>
          {ISSUE_PRIORITIES.map((item) => (
            <SelectItem key={item} value={item} className="capitalize">
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={type} onValueChange={pickType} disabled={pending}>
        <SelectTrigger className="w-auto min-w-32" aria-label="Set type">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_CHANGE}>No change</SelectItem>
          {ISSUE_TYPES.map((item) => (
            <SelectItem key={item} value={item} className="capitalize">
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <form onSubmit={submitEstimate} className="flex items-center gap-1">
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          value={estimate}
          onChange={(event) => setEstimate(event.target.value)}
          placeholder="Estimate"
          aria-label="Set estimate in story points"
          className="w-28"
          disabled={pending}
        />
        <Button type="submit" variant="ghost" size="sm" disabled={pending}>
          Set
        </Button>
      </form>

      <Select value={assignee} onValueChange={pickAssignee} disabled={pending}>
        <SelectTrigger className="w-auto min-w-36" aria-label="Set assignee">
          <SelectValue placeholder="Assignee" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_CHANGE}>No change</SelectItem>
          <SelectItem value="unassigned">Unassigned</SelectItem>
          {members.map((member) => (
            <SelectItem key={member.id} value={member.id}>
              {member.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={label} onValueChange={pickLabel} disabled={pending}>
        <SelectTrigger className="w-auto min-w-32" aria-label="Set labels">
          <SelectValue placeholder="Labels" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_CHANGE}>No change</SelectItem>
          <SelectItem value="clear">Clear labels</SelectItem>
          {labels.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={sprint} onValueChange={pickSprint} disabled={pending}>
        <SelectTrigger className="w-auto min-w-36" aria-label="Move to sprint">
          <SelectValue placeholder="Sprint" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_CHANGE}>No change</SelectItem>
          <SelectItem value="backlog">Backlog</SelectItem>
          {sprints.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.isActive ? `★ ${item.name}` : item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-destructive hover:text-destructive"
            disabled={pending}
          >
            <Trash2Icon className="size-4" aria-hidden="true" />
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {count} {count === 1 ? "issue" : "issues"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the selected{" "}
              {count === 1 ? "issue" : "issues"} and their comments, activity,
              and notifications. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => onApply({ kind: "delete" })}
            >
              Delete {count} {count === 1 ? "issue" : "issues"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}

/** Container that mounts/unmounts the bar with an exit animation. */
export function BulkActionBarWrapper({
  visible,
  ...props
}: BulkActionBarProps & { visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && <BulkActionBar {...props} />}
    </AnimatePresence>
  );
}
