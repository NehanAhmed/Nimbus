import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import type { IssuePriority, IssueStatus } from "@nimbus/types/constants.js";
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from "@nimbus/types/constants.js";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertCircleIcon,
  FolderKanbanIcon,
  PlusIcon,
  SearchIcon,
  Settings2Icon,
  TagIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { IssueCardContent } from "../../components/issues/issue-card";
import { BoardColumn } from "../../components/board/board-column";
import { useDebounce } from "../../lib/use-debounce";
import type { IssueCacheFilters } from "../../features/issues/queries/use-issues";
import { useIssues } from "../../features/issues/queries/use-issues";
import { useReorderIssue } from "../../features/issues/queries/use-reorder-issue";
import { useBoardColumns } from "../../features/issues/hooks/use-board-columns";
import { useLabels } from "../../features/labels/queries/use-labels";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { useWorkspaceMembers } from "../../features/workspaces/queries/use-workspace-members";
import { IssueDialog } from "./issue-dialog";

/**
 * The kanban board for a workspace. Issues are fetched with optional filters
 * (search, priority, assignee, label) and grouped into four columns — the
 * status columns are fixed by the product model. Cards can be dragged between
 * columns (persisted as a status change) and reordered within a column
 * (persisted as a position change via the reorder endpoint). Creating a new
 * issue happens through `IssueDialog` (optionally preseeded to a column's
 * status); editing and deleting happen on the per-issue detail page.
 */
export function WorkspaceBoardPage() {
  const { workspaceSlug } = useParams();
  const {
    data: workspace,
    isPending: isWorkspacePending,
    isError: isWorkspaceError,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceSlug);
  const { data: members } = useWorkspaceMembers(workspaceSlug);
  const { data: labels } = useLabels(workspaceSlug);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [priority, setPriority] = useState<"all" | IssuePriority>("all");
  const [assigneeId, setAssigneeId] = useState("all");
  const [labelId, setLabelId] = useState("all");

  const filters = useMemo<IssueCacheFilters>(() => {
    const next: IssueCacheFilters = {};
    const trimmed = debouncedSearch.trim();
    if (trimmed) next.search = trimmed;
    if (priority !== "all") next.priority = priority;
    if (assigneeId !== "all") next.assigneeId = assigneeId;
    if (labelId !== "all") next.labelId = labelId;
    return next;
  }, [debouncedSearch, priority, assigneeId, labelId]);

  const hasActiveFilters = Object.keys(filters).length > 0;

  const issuesQuery = useIssues(workspaceSlug, filters);
  const allIssues = useMemo(
    () => issuesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [issuesQuery.data],
  );

  const board = useBoardColumns(allIssues);
  const reorderIssue = useReorderIssue();

  const memberNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of members ?? []) map.set(member.id, member.name);
    return map;
  }, [members]);

  const reduceMotion = useReducedMotion();
  const [activeIssueId, setActiveIssueId] = useState<string | null>(null);
  const activeIssue = activeIssueId
    ? board.issueById.get(activeIssueId)
    : undefined;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragStart(event: DragStartEvent) {
    const activeId = String(event.active.id);
    board.beginDrag(activeId);
    setActiveIssueId(activeId);
  }

  /** Live re-order while hovering over another column. */
  function handleDragOver(event: DragOverEvent) {
    if (!event.over) return;
    board.handleDragOver(String(event.active.id), event);
  }

  /**
   * Final placement. Persists the drop through the reorder endpoint — a
   * cross-column move becomes a status + position change, an intra-column
   * reorder a position change — so board order survives a reload. The reorder
   * endpoint atomically moves every listed issue into `status` with a
   * sequential `position`, so it covers both cases in one write.
   */
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const activeId = String(active.id);
    setActiveIssueId(null);

    if (!over) {
      board.reset();
      return;
    }

    const move = board.handleDragEnd(activeId, event);
    board.endDrag();

    if (!move || !workspace) return;

    if (reorderIssue.isMoving(activeId)) {
      board.reset();
      toast.info("Still saving the previous change — try again in a moment.");
      return;
    }

    reorderIssue.mutate({
      workspaceSlug: workspace.slug,
      status: move.to,
      issueIds: move.orderedIds,
    });
  }

  function handleDragCancel() {
    board.reset();
    setActiveIssueId(null);
  }

  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState<IssueStatus>("todo");

  function openCreate(status: IssueStatus) {
    setCreateStatus(status);
    setCreateOpen(true);
  }

  function resetFilters() {
    setSearch("");
    setPriority("all");
    setAssigneeId("all");
    setLabelId("all");
  }

  return (
    <div className="flex flex-col gap-6">
      {isWorkspacePending && <BoardPageSkeleton />}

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

      {!isWorkspacePending && !isWorkspaceError && workspace && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-2xl font-semibold tracking-tight">
                {workspace.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <TagIcon className="size-3.5" aria-hidden="true" />
                  {workspace.slug}
                </span>
                <span className="flex items-center gap-1.5">
                  <UsersIcon className="size-3.5" aria-hidden="true" />
                  {workspace.memberCount}{" "}
                  {workspace.memberCount === 1 ? "member" : "members"}
                </span>
                {workspace.role && (
                  <Badge variant="outline" className="capitalize">
                    {workspace.role}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(workspace.role === "admin" || workspace.role === "owner") && (
                <Button asChild variant="outline" size="lg">
                  <Link to={`/workspaces/${workspace.slug}/settings`}>
                    <Settings2Icon className="size-4" aria-hidden="true" />
                    Settings
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" size="lg">
                <Link to={`/workspaces/${workspace.slug}/members`}>
                  <UsersIcon className="size-4" aria-hidden="true" />
                  Members
                </Link>
              </Button>
              <Button
                variant="pill"
                size="lg"
                onClick={() => openCreate("todo")}
              >
                <PlusIcon aria-hidden="true" />
                New issue
              </Button>
            </div>
          </header>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-72">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search issues…"
                className="pl-9"
                aria-label="Search issues"
              />
            </div>
            <Select
              value={priority}
              onValueChange={(value) =>
                setPriority(value as "all" | IssuePriority)
              }
            >
              <SelectTrigger className="w-auto min-w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                {ISSUE_PRIORITIES.map((item) => (
                  <SelectItem key={item} value={item} className="capitalize">
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={assigneeId} onValueChange={setAssigneeId}>
              <SelectTrigger className="w-auto min-w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Everyone</SelectItem>
                {members?.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={labelId} onValueChange={setLabelId}>
              <SelectTrigger className="w-auto min-w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All labels</SelectItem>
                {labels?.map((label) => (
                  <SelectItem key={label.id} value={label.id}>
                    {label.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <XIcon className="size-4" aria-hidden="true" />
                Clear
              </Button>
            )}
          </div>

          {issuesQuery.isError && (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>
                  {issuesQuery.error instanceof Error
                    ? issuesQuery.error.message
                    : "Failed to load issues."}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => issuesQuery.refetch()}
                >
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!issuesQuery.isError && issuesQuery.isPending && (
            <BoardGridSkeleton />
          )}

          {!issuesQuery.isError &&
            !issuesQuery.isPending &&
            allIssues.length === 0 && (
              <EmptyState
                hasActiveFilters={hasActiveFilters}
                onCreate={() => openCreate("todo")}
                onReset={resetFilters}
              />
            )}

          {!issuesQuery.isError &&
            !issuesQuery.isPending &&
            allIssues.length > 0 && (
              <>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCorners}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDragEnd={handleDragEnd}
                  onDragCancel={handleDragCancel}
                >
                  <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {ISSUE_STATUSES.map((status) => (
                      <BoardColumn
                        key={status}
                        status={status}
                        issueIds={board.columns[status]}
                        issuesById={board.issueById}
                        workspaceSlug={workspace.slug}
                        memberNameById={memberNameById}
                        onAdd={() => openCreate(status)}
                      />
                    ))}
                  </div>
                  <DragOverlay
                    dropAnimation={{
                      duration: 150,
                      easing: "cubic-bezier(0.2, 0, 0, 1)",
                    }}
                    modifiers={[restrictToWindowEdges]}
                  >
                    {activeIssue && (
                      <motion.div
                        aria-hidden="true"
                        initial={reduceMotion ? false : { scale: 1.04 }}
                        animate={{ scale: 1.04 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="rotate-1"
                      >
                        <IssueCardContent
                          issue={activeIssue}
                          assigneeName={
                            activeIssue.assigneeId
                              ? memberNameById.get(activeIssue.assigneeId)
                              : undefined
                          }
                          className="shadow-elevated"
                        />
                      </motion.div>
                    )}
                  </DragOverlay>
                </DndContext>

                {issuesQuery.hasNextPage && (
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void issuesQuery.fetchNextPage()}
                      disabled={issuesQuery.isFetchingNextPage}
                    >
                      {issuesQuery.isFetchingNextPage && (
                        <Spinner className="size-4" />
                      )}
                      Load more
                    </Button>
                  </div>
                )}
              </>
            )}
        </>
      )}

      <IssueDialog
        workspaceSlug={workspace?.slug ?? ""}
        issue={null}
        initialStatus={createStatus}
        members={members}
        labels={labels}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </div>
  );
}

function EmptyState({
  hasActiveFilters,
  onCreate,
  onReset,
}: {
  hasActiveFilters: boolean;
  onCreate: () => void;
  onReset: () => void;
}) {
  return (
    <div className="rounded-lg border border-hairline bg-card">
      <Empty>
        <EmptyMedia variant="icon">
          <FolderKanbanIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyContent>
          <EmptyHeader>
            <EmptyTitle>
              {hasActiveFilters ? "No matching issues" : "No issues yet"}
            </EmptyTitle>
            <EmptyDescription>
              {hasActiveFilters
                ? "Try removing a filter or clearing the search to see more."
                : "Create your first issue to start filling the board."}
            </EmptyDescription>
          </EmptyHeader>
          {hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={onReset}>
              Clear filters
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={onCreate}>
              <PlusIcon aria-hidden="true" />
              Create your first issue
            </Button>
          )}
        </EmptyContent>
      </Empty>
    </div>
  );
}

function BoardGridSkeleton() {
  return (
    <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {ISSUE_STATUSES.map((status) => (
        <div key={status} className="flex flex-col gap-3">
          <Skeleton className="h-6 w-28" />
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

function BoardPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72" />
      </header>
      <Skeleton className="h-10 w-full" />
      <BoardGridSkeleton />
    </div>
  );
}
