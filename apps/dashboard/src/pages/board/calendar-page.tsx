import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircleIcon,
  CalendarX2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatIssueKey } from "../../lib/format";
import { formatDay, isoToUtcDay, isIssueOverdue } from "../../lib/dates";
import type { IssueSummary } from "../../features/issues/api/issues-api";
import { useIssues } from "../../features/issues/queries/use-issues";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABEL: Intl.DateTimeFormatOptions = {
  month: "long",
  year: "numeric",
};

/**
 * `/workspaces/:workspaceSlug/calendar` — a month view of the workspace's
 * issues grouped by due date, plus an overdue strip. Each day cell lists the
 * issues due that day (overdue ones in the destructive tone); clicking a chip
 * opens the issue's detail page. The grid is custom-built so a day can carry
 * many chips without fighting the date-picker's single-selection internals.
 */
export function CalendarPage() {
  const { workspaceSlug } = useParams();
  const {
    data: workspace,
    isPending: isWorkspacePending,
    isError: isWorkspaceError,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceSlug);

  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const reduceMotion = useReducedMotion();

  const issuesQuery = useIssues(workspaceSlug);
  const issues = useMemo(
    () => issuesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [issuesQuery.data],
  );

  // Load every page so the calendar is a complete month view, not just the
  // first page of newest-first issues.
  useEffect(() => {
    if (issuesQuery.hasNextPage && !issuesQuery.isFetchingNextPage) {
      void issuesQuery.fetchNextPage();
    }
  }, [issuesQuery]);

  const byDay = useMemo(() => {
    const map = new Map<string, IssueSummary[]>();
    for (const issue of issues) {
      if (!issue.dueDate) continue;
      const day = isoToUtcDay(issue.dueDate);
      const current = map.get(day) ?? [];
      map.set(day, [...current, issue]);
    }
    return map;
  }, [issues]);

  const overdue = useMemo(
    () =>
      issues
        .filter(
          (issue) =>
            issue.dueDate && isIssueOverdue(issue.dueDate, issue.status),
        )
        .sort(
          (a, b) =>
            new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime(),
        ),
    [issues],
  );

  const weeks = useMemo(() => monthGrid(month), [month]);

  if (isWorkspacePending) return <CalendarPageSkeleton />;

  if (isWorkspaceError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon aria-hidden="true" />
        <AlertDescription className="flex items-center justify-between gap-3">
          <span>
            {workspaceError instanceof Error
              ? workspaceError.message
              : "Failed to load workspace."}
          </span>
          <Button variant="outline" size="sm" onClick={() => refetchWorkspace()}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!workspace) return null;

  const totalDue = byDay.size > 0 || issues.some((issue) => issue.dueDate);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Calendar
          </h1>
          <p className="text-sm text-muted-foreground">
            Issues across {workspace.name} grouped by due date.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMonth(startOfMonth(new Date()))}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth(addMonths(month, -1))}
          >
            <ChevronLeftIcon className="size-4" aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-4 rounded-lg border border-hairline bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold">
            {month.toLocaleDateString(undefined, MONTH_LABEL)}
          </h2>
          {overdue.length > 0 && (
            <Badge variant="outline" className="gap-1 text-destructive">
              <AlertCircleIcon className="size-3" aria-hidden="true" />
              {overdue.length} overdue
            </Badge>
          )}
        </div>

        {issuesQuery.isError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>Failed to load issues.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => issuesQuery.refetch()}
              >
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : issuesQuery.isPending ? (
          <CalendarGridSkeleton />
        ) : !totalDue ? (
          <Empty>
            <EmptyMedia variant="icon">
              <CalendarX2Icon aria-hidden="true" />
            </EmptyMedia>
            <EmptyContent>
              <EmptyHeader>
                <EmptyTitle>Nothing scheduled</EmptyTitle>
                <EmptyDescription>
                  Set a due date on an issue and it will appear here.
                </EmptyDescription>
              </EmptyHeader>
            </EmptyContent>
          </Empty>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={month.toISOString()}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex flex-col gap-2"
            >
              <div
                className="grid grid-cols-7 gap-px"
                role="grid"
                aria-label={month.toLocaleDateString(undefined, MONTH_LABEL)}
              >
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="px-2 py-1.5 text-center text-xs font-medium text-muted-foreground"
                  >
                    {day}
                  </div>
                ))}
                {weeks.flatMap((week, weekIndex) =>
                  week.map((day, dayIndex) => {
                    const key = day ? isoToUtcDay(day.toISOString()) : "";
                    const dayIssues = key ? byDay.get(key) : undefined;
                    return (
                      <div
                        key={`${weekIndex}-${dayIndex}`}
                        role="gridcell"
                        className={cn(
                          "flex min-h-24 flex-col gap-1 rounded-md border border-hairline/70 p-1.5",
                          !day && "bg-canvas-soft/60",
                          isToday(day) && "ring-1 ring-primary/40",
                        )}
                      >
                        <span
                          className={cn(
                            "px-1 text-xs tabular-nums",
                            isToday(day)
                              ? "font-semibold text-primary"
                              : "text-muted-foreground",
                          )}
                        >
                          {day ? day.getDate() : ""}
                        </span>
                        <div className="flex min-w-0 flex-col gap-1">
                          {(dayIssues ?? []).slice(0, 3).map((issue) => (
                            <IssueChip
                              key={issue.id}
                              workspaceSlug={workspace.slug}
                              issue={issue}
                            />
                          ))}
                          {(dayIssues?.length ?? 0) > 3 && (
                            <span className="px-1 text-xs text-muted-foreground">
                              +{(dayIssues?.length ?? 0) - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  }),
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {overdue.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-sm font-medium text-destructive">
            <AlertCircleIcon className="size-4" aria-hidden="true" />
            Overdue
          </h2>
          <ol className="flex flex-col divide-y divide-hairline rounded-lg border border-hairline bg-card">
            {overdue.map((issue) => (
              <li key={issue.id}>
                <Link
                  to={`/workspaces/${workspace.slug}/issues/${issue.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-canvas-soft"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
                      {formatIssueKey(issue.number)}
                    </span>
                    <span className="truncate">{issue.title}</span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-destructive">
                    {formatDay(issue.dueDate!)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function IssueChip({
  workspaceSlug,
  issue,
}: {
  workspaceSlug: string;
  issue: IssueSummary;
}) {
  const overdue = isIssueOverdue(issue.dueDate, issue.status);
  return (
    <Link
      to={`/workspaces/${workspaceSlug}/issues/${issue.id}`}
      className={cn(
        "line-clamp-1 rounded-sm px-1.5 py-0.5 text-xs transition-colors",
        overdue
          ? "bg-destructive/10 text-destructive hover:bg-destructive/15"
          : "bg-primary/10 text-primary hover:bg-primary/15",
      )}
      title={issue.title}
    >
      {issue.title}
    </Link>
  );
}

function CalendarGridSkeleton() {
  return (
    <div className="grid grid-cols-7 gap-px">
      {Array.from({ length: 35 }).map((_, index) => (
        <Skeleton key={index} className="h-24 rounded-md" />
      ))}
    </div>
  );
}

function CalendarPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-[28rem] w-full" />
    </div>
  );
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function isToday(date: Date | null): boolean {
  if (!date) return false;
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

/** Weeks of days for a month, padded to full calendar weeks (null = outside). */
function monthGrid(month: Date): (Date | null)[][] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(month.getFullYear(), month.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}