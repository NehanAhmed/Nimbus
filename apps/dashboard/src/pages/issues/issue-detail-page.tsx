import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightLeftIcon,
  CalendarIcon,
  ClockIcon,
  GaugeIcon,
  PencilIcon,
  UserRoundIcon,
} from "lucide-react";
import { useAuth } from "../../features/auth/auth-context";
import { StatusBadge, statusLabel } from "../../components/issues/status-badge";
import { PriorityBadge } from "../../components/issues/priority-badge";
import { TypeBadge } from "../../components/issues/type-badge";
import { LabelBadge } from "../../components/labels/label-badge";
import { CommentThread } from "../../components/comments/comment-thread";
import { Markdown } from "../../components/markdown/markdown";
import { formatDateTime, formatIssueKey, formatRelativeTime } from "../../lib/format";
import { formatDay, isIssueOverdue } from "../../lib/dates";
import type { IssueActivityEntry } from "../../features/issues/api/issues-api";
import { useIssue } from "../../features/issues/queries/use-issue";
import { useIssueActivity } from "../../features/issues/queries/use-issue-activity";
import { useLabels } from "../../features/labels/queries/use-labels";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { useWorkspaceMembers } from "../../features/workspaces/queries/use-workspace-members";
import { IssueDialog } from "../board/issue-dialog";
import { WatchButton } from "../../components/issues/watch-button";
import {
  BlockedBadge,
  DependenciesPanel,
} from "../../components/issues/dependencies-panel";

/**
 * `/workspaces/:workspaceSlug/issues/:issueId` — a single issue's detail view:
 * description, metadata, and the full activity feed. Editing and deleting go
 * through `IssueDialog`; the delete action is offered only to creators and
 * admins/owners (the backend enforces the same guard).
 */
export function IssueDetailPage() {
  const { workspaceSlug, issueId } = useParams();
  const { user } = useAuth();
  const {
    data: workspace,
    isPending: isWorkspacePending,
    isError: isWorkspaceError,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceSlug);
  const {
    data: issue,
    isPending: isIssuePending,
    isError: isIssueError,
    error: issueError,
    refetch: refetchIssue,
  } = useIssue(workspaceSlug, issueId);
  const { data: members } = useWorkspaceMembers(workspaceSlug);
  const { data: labels } = useLabels(workspaceSlug);
  const [dialogOpen, setDialogOpen] = useState(false);

  const memberNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of members ?? []) map.set(member.id, member.name);
    return map;
  }, [members]);

  const canDelete = Boolean(
    issue &&
    user &&
    (issue.creator.id === user.id ||
      workspace?.role === "admin" ||
      workspace?.role === "owner"),
  );

  const isPending = isWorkspacePending || isIssuePending;

  return (
    <div className="flex flex-col gap-6">
      {isPending && <IssueDetailSkeleton />}

      {isWorkspaceError && (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>
              {workspaceError instanceof Error
                ? workspaceError.message
                : "Failed to load workspace."}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchWorkspace()}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isWorkspaceError && isIssueError && (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>
              {issueError instanceof Error
                ? issueError.message
                : "Failed to load issue."}
            </span>
            <Button variant="outline" size="sm" onClick={() => refetchIssue()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isWorkspaceError &&
        !isIssueError &&
        !isPending &&
        issue &&
        workspace &&
        user && (
          <>
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="mr-auto -ml-2 text-muted-foreground"
                >
                  <Link to={`/workspaces/${workspace.slug}`}>
                    <ArrowLeftIcon className="size-4" aria-hidden="true" />
                    Back to {workspace.name}
                  </Link>
                </Button>
                <h1 className="font-heading text-2xl font-semibold tracking-tight">
                  {issue.title}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium tabular-nums text-muted-foreground">
                    {formatIssueKey(issue.number)}
                  </span>
                  <StatusBadge status={issue.status} />
                  <PriorityBadge priority={issue.priority} />
                  <TypeBadge type={issue.type} />
                  {issue.blocked && <BlockedBadge />}
                  {issue.labels.length > 0 && (
                    <span className="flex flex-wrap gap-1">
                      {issue.labels.map((label) => (
                        <LabelBadge
                          key={label.id}
                          name={label.name}
                          color={label.color}
                        />
                      ))}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <WatchButton
                  workspaceSlug={workspace.slug}
                  issueId={issue.id}
                />
                <Button
                  variant="pill"
                  size="lg"
                  onClick={() => setDialogOpen(true)}
                >
                  <PencilIcon className="size-4" aria-hidden="true" />
                  Edit
                </Button>
              </div>
            </header>

            <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
              <div className="flex min-w-0 flex-col gap-6">
                <Card>
                  <CardContent className="flex flex-col gap-2 p-5">
                    <h2 className="text-sm font-medium">Description</h2>
                    {issue.description ? (
                      <Markdown>{issue.description}</Markdown>
                    ) : (
                      <p className="text-sm text-muted-foreground/70">
                        No description provided.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <CommentThread
                  workspaceSlug={workspace.slug}
                  issueId={issue.id}
                  currentUserId={user.id}
                  canDeleteOthers={workspace.role === "admin" || workspace.role === "owner"}
                />

                <ActivityFeed
                  workspaceSlug={workspace.slug}
                  issueId={issue.id}
                  memberNameById={memberNameById}
                />
              </div>

              <aside className="flex min-w-0 flex-col gap-3">
                <Card>
                  <CardContent className="flex flex-col gap-4 p-5">
                    <MetaRow
                      icon={UserRoundIcon}
                      label="Assignee"
                      value={
                        issue.assignee ? issue.assignee.name : "Unassigned"
                      }
                    />
                    <MetaRow
                      icon={GaugeIcon}
                      label="Estimate"
                      value={
                        issue.estimate === null
                          ? "Unestimated"
                          : `${issue.estimate} points`
                      }
                    />
                    <MetaRow
                      icon={UserRoundIcon}
                      label="Created by"
                      value={issue.creator.name}
                    />
                    <MetaRow
                      icon={CalendarIcon}
                      label="Start date"
                      value={
                        issue.startDate
                          ? formatDay(issue.startDate)
                          : "Not set"
                      }
                    />
                    <MetaRow
                      icon={CalendarIcon}
                      label="Due date"
                      value={
                        issue.dueDate
                          ? `${formatDay(issue.dueDate)}${
                              isIssueOverdue(issue.dueDate, issue.status)
                                ? " · Overdue"
                                : ""
                            }`
                          : "Not set"
                      }
                      tone={
                        issue.dueDate &&
                        isIssueOverdue(issue.dueDate, issue.status)
                          ? "destructive"
                          : "default"
                      }
                    />
                    <MetaRow
                      icon={ClockIcon}
                      label="Created"
                      value={formatDateTime(issue.createdAt)}
                    />
                    <MetaRow
                      icon={ClockIcon}
                      label="Updated"
                      value={formatDateTime(issue.updatedAt)}
                    />
                  </CardContent>
                </Card>

                <DependenciesPanel
                  workspaceSlug={workspace.slug}
                  issueId={issue.id}
                  currentUserId={user.id}
                  isManager={
                    workspace.role === "admin" || workspace.role === "owner"
                  }
                />
              </aside>
            </div>

            <IssueDialog
              workspaceSlug={workspace.slug}
              issue={issue}
              canDelete={canDelete}
              members={members}
              labels={labels}
              open={dialogOpen}
              onOpenChange={setDialogOpen}
            />
          </>
        )}
    </div>
  );
}

interface MetaRowProps {
  icon: typeof UserRoundIcon;
  label: string;
  value: string;
  tone?: "default" | "destructive";
}

function MetaRow({ icon: Icon, label, value, tone = "default" }: MetaRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </span>
      <span
        className={cn(
          "text-right font-medium",
          tone === "destructive" && "text-destructive",
        )}
      >
        {value}
      </span>
    </div>
  );
}

function ActivityFeed({
  workspaceSlug,
  issueId,
  memberNameById,
}: {
  workspaceSlug: string;
  issueId: string;
  memberNameById: Map<string, string>;
}) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useIssueActivity(workspaceSlug, issueId);

  const entries = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon aria-hidden="true" />
        <AlertDescription className="flex items-center justify-between gap-3">
          <span>
            {error instanceof Error
              ? error.message
              : "Failed to load activity."}
          </span>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-32" />
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="p-0">
          <Empty>
            <EmptyMedia variant="icon">
              <ArrowRightLeftIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyContent>
              <EmptyHeader>
                <EmptyTitle>No activity yet</EmptyTitle>
                <EmptyDescription>
                  Changes to this issue will show up here.
                </EmptyDescription>
              </EmptyHeader>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    );
  }

  return (
    <section className="flex flex-col gap-3" aria-label="Activity">
      <h2 className="text-sm font-medium">Activity</h2>
      <ol className="flex flex-col">
        {entries.map((entry) => (
          <ActivityEntry
            key={entry.id}
            entry={entry}
            memberNameById={memberNameById}
          />
        ))}
      </ol>
      {hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage && <Spinner className="size-4" />}
            Load more
          </Button>
        </div>
      )}
    </section>
  );
}

interface ActivityEntryProps {
  entry: IssueActivityEntry;
  memberNameById: Map<string, string>;
}

function ActivityEntry({ entry, memberNameById }: ActivityEntryProps) {
  return (
    <li className="flex gap-3 border-b border-hairline py-3 last:border-b-0">
      <Avatar size="sm" className="mt-0.5">
        {entry.user.avatarUrl && (
          <AvatarImage src={entry.user.avatarUrl} alt={entry.user.name} />
        )}
        <AvatarFallback>{initials(entry.user.name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col gap-0.5 text-sm">
        <p className="text-foreground">
          {humanizeActivity(entry, memberNameById)}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatRelativeTime(entry.createdAt)}
        </p>
      </div>
    </li>
  );
}

/** Human-readable sentence for an activity entry given its `action` + `meta`. */
function humanizeActivity(
  entry: IssueActivityEntry,
  memberNameById: Map<string, string>,
): string {
  const actor = entry.user.name;
  const meta = entry.meta;

  switch (entry.action) {
    case "created":
      return `${actor} created this issue`;
    case "updated":
      return `${actor} updated the issue`;
    case "status_changed": {
      const from = statusLabelForMeta(meta?.from);
      const to = statusLabelForMeta(meta?.to);
      return `${actor} changed the status from ${from} to ${to}`;
    }
    case "assigned": {
      const name = meta?.to
        ? (memberNameById.get(meta.to) ?? "a member")
        : "someone";
      return `${actor} assigned this issue to ${name}`;
    }
    case "unassigned":
      return `${actor} unassigned this issue`;
    case "label_added":
      return `${actor} added the label "${meta?.labelName ?? "unknown"}"`;
    case "label_removed":
      return `${actor} removed the label "${meta?.labelName ?? "unknown"}"`;
  }
}

/** Maps a status string from an activity meta to a humanized label, tolerating unknowns. */
function statusLabelForMeta(value: string | null | undefined): string {
  if (
    value === "todo" ||
    value === "in_progress" ||
    value === "in_review" ||
    value === "done"
  ) {
    return statusLabel(value);
  }
  return value ?? "unknown";
}

function IssueDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-5 w-48" />
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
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
