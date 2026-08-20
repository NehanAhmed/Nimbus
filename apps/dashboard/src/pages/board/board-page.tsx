import { useEffect, useMemo, useState } from "react";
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
import { useAuth } from "../../features/auth/auth-context";
import type {
  IssuePriority,
  IssueStatus,
  IssueType,
} from "@nimbus/types/constants.js";
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
} from "@nimbus/types/constants.js";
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
  CalendarRangeIcon,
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
import { BulkActionBarWrapper } from "../../components/board/bulk-action-bar";
import { useDebounce } from "../../lib/use-debounce";
import type { IssueCacheFilters } from "../../features/issues/queries/use-issues";
import { useIssues } from "../../features/issues/queries/use-issues";
import { useReorderIssue } from "../../features/issues/queries/use-reorder-issue";
import { useBulkUpdateIssues } from "../../features/issues/queries/use-bulk-update-issues";
import { useBoardColumns } from "../../features/issues/hooks/use-board-columns";
import { useIssueSelection } from "../../features/issues/hooks/use-issue-selection";
import { useLabels } from "../../features/labels/queries/use-labels";
import { useTemplates } from "../../features/templates/queries/use-templates";
import { useSprints } from "../../features/sprints/queries/use-sprints";
import { SprintsManager } from "../../features/sprints/components/sprints-manager";
import { ViewsMenu } from "../../features/views/components/views-menu";
import { ExportMenu } from "../../features/issues/components/export-menu";
import type { ViewFilters } from "../../features/views/api/views-api";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { useWorkspaceMembers } from "../../features/workspaces/queries/use-workspace-members";
import type { BulkIssueAction } from "../../features/issues/api/issues-api";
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
  const { user } = useAuth();
  const {
    data: workspace,
    isPending: isWorkspacePending,
    isError: isWorkspaceError,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceSlug);
  const { data: members } = useWorkspaceMembers(workspaceSlug);
  const { data: labels } = useLabels(workspaceSlug);
  const { data: templates } = useTemplates(workspaceSlug);
  const { data: sprints } = useSprints(workspaceSlug);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [priority, setPriority] = useState<"all" | IssuePriority>("all");
  const [type, setType] = useState<"all" | IssueType>("all");
  const [assigneeId, setAssigneeId] = useState("all");
  const [labelId, setLabelId] = useState("all");
  /** `"all"`, `"backlog"`, or a sprint id to scope the board. */
  const [scope, setScope] = useState<string>("all");
  const [sprintsOpen, setSprintsOpen] = useState(false);

  const filters = useMemo<IssueCacheFilters>(() => {
    const next: IssueCacheFilters = {};
    const trimmed = debouncedSearch.trim();
    if (trimmed) next.search = trimmed;
    if (priority !== "all") next.priority = priority;
    if (type !== "all") next.type = type;
    if (assigneeId !== "all") next.assigneeId = assigneeId;
    if (labelId !== "all") next.labelId = labelId;
    return next;
  }, [debouncedSearch, priority, type, assigneeId, labelId]);

  const hasActiveFilters = Object.keys(filters).length > 0;

  /** The immediate filter-control state (un-debounced) for saving a view. */
  const currentControlFilters = useMemo<IssueCacheFilters>(() => {
    const next: IssueCacheFilters = {};
    const trimmed = search.trim();
    if (trimmed) next.search = trimmed;
    if (priority !== "all") next.priority = priority;
    if (type !== "all") next.type = type;
    if (assigneeId !== "all") next.assigneeId = assigneeId;
    if (labelId !== "all") next.labelId = labelId;
    return next;
  }, [search, priority, type, assigneeId, labelId]);

  const issuesQuery = useIssues(workspaceSlug, filters);
  const allIssues = useMemo(
    () => issuesQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [issuesQuery.data],
  );

  /** Applies a saved view's filters to the board's filter controls. */
  function applyViewFilters(viewFilters: ViewFilters) {
    setSearch(viewFilters.search ?? "");
    setPriority(viewFilters.priority ?? "all");
    setType(viewFilters.type ?? "all");
    setAssigneeId(viewFilters.assigneeId ?? "all");
    setLabelId(viewFilters.labelId ?? "all");
    toast.success("View applied");
  }

  /** Scope is a client-side filter over the fetched set. */
  const scopedIssues = useMemo(() => {
    if (scope === "all") return allIssues;
    return allIssues.filter((issue) =>
      scope === "backlog"
        ? issue.sprintId === null
        : issue.sprintId === scope,
    );
  }, [allIssues, scope]);

  const activeSprint = sprints?.find((sprint) => sprint.isActive);
  const scopedSprint = scope !== "all" && scope !== "backlog"
    ? sprints?.find((sprint) => sprint.id === scope)
    : undefined;

  const board = useBoardColumns(scopedIssues);
  const reorderIssue = useReorderIssue();

  const memberNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of members ?? []) map.set(member.id, member.name);
    return map;
  }, [members]);

  const memberAvatarById = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const member of members ?? [])
      map.set(member.id, member.avatarUrl ?? null);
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
    setType("all");
    setAssigneeId("all");
    setLabelId("all");
  }

  const { selectedIds, toggleIssue, clearSelection, selectOnly } =
    useIssueSelection();
  const bulkUpdate = useBulkUpdateIssues();

  // A different filter or scope shows a different set of issues — selections
  // from a previous view would be stale, so drop them.
  useEffect(() => {
    clearSelection();
  }, [filters, scope, clearSelection]);

  /** The bulk endpoint is admin-gated, so only admins/owners get the UI. */
  const canBulk =
    workspace !== undefined &&
    (workspace.role === "admin" || workspace.role === "owner");

  function applyBulkAction(action: BulkIssueAction) {
    if (!workspace || selectedIds.size === 0) return;
    bulkUpdate.mutate(
      {
        workspaceSlug: workspace.slug,
        issueIds: [...selectedIds],
        action,
      },
      { onSuccess: () => clearSelection() },
    );
  }

  const allVisibleSelected =
    scopedIssues.length > 0 &&
    scopedIssues.every((issue) => selectedIds.has(issue.id));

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
            <Select
              value={type}
              onValueChange={(value) => setType(value as "all" | IssueType)}
            >
              <SelectTrigger className="w-auto min-w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {ISSUE_TYPES.map((item) => (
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
            <span className="mx-1 hidden h-5 w-px bg-hairline sm:block" aria-hidden="true" />
            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger className="w-auto min-w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All issues</SelectItem>
                <SelectItem value="backlog">Backlog</SelectItem>
                {sprints?.map((sprint) => (
                  <SelectItem key={sprint.id} value={sprint.id}>
                    {sprint.isActive && activeSprint?.id === sprint.id
                      ? `★ ${sprint.name}`
                      : sprint.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setSprintsOpen(true)}>
              <CalendarRangeIcon className="size-4" aria-hidden="true" />
              Sprints
            </Button>
            {workspace && user && (
              <ViewsMenu
                workspaceSlug={workspace.slug}
                currentFilters={currentControlFilters}
                onApply={applyViewFilters}
                currentUserId={user.id}
                isManager={
                  workspace.role === "admin" || workspace.role === "owner"
                }
              />
            )}
            {workspace && (
              <ExportMenu
                workspaceSlug={workspace.slug}
                filters={currentControlFilters}
              />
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
            scopedIssues.length === 0 && (
              <EmptyState
                hasActiveFilters={hasActiveFilters}
                scope={scope}
                scopedSprintName={scopedSprint?.name}
                onCreate={() => openCreate("todo")}
                onReset={resetFilters}
              />
            )}

          {!issuesQuery.isError &&
            !issuesQuery.isPending &&
            scopedIssues.length > 0 && (
              <>
                <BulkActionBarWrapper
                  visible={canBulk && selectedIds.size > 0}
                  count={selectedIds.size}
                  allVisibleSelected={allVisibleSelected}
                  onSelectAll={() =>
                    selectOnly(scopedIssues.map((issue) => issue.id))
                  }
                  onClear={clearSelection}
                  onApply={applyBulkAction}
                  members={members ?? []}
                  labels={labels ?? []}
                  sprints={sprints ?? []}
                  pending={bulkUpdate.isPending}
                />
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
                        memberAvatarById={memberAvatarById}
                        onAdd={() => openCreate(status)}
                        selectedIds={canBulk ? selectedIds : undefined}
                        onToggleSelect={canBulk ? toggleIssue : undefined}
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
                          assigneeAvatarUrl={
                            activeIssue.assigneeId
                              ? memberAvatarById.get(activeIssue.assigneeId) ??
                                null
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
        initialSprintId={
          scope !== "all" && scope !== "backlog" ? scope : undefined
        }
        members={members}
        labels={labels}
        templates={templates}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />

      <SprintsManager
        workspaceSlug={workspace?.slug ?? ""}
        open={sprintsOpen}
        onOpenChange={setSprintsOpen}
      />
    </div>
  );
}

function EmptyState({
  hasActiveFilters,
  scope,
  scopedSprintName,
  onCreate,
  onReset,
}: {
  hasActiveFilters: boolean;
  scope: string;
  scopedSprintName?: string;
  onCreate: () => void;
  onReset: () => void;
}) {
  const isEmptyScope = !hasActiveFilters && scope !== "all";
  const title = hasActiveFilters
    ? "No matching issues"
    : scope === "backlog"
      ? "Backlog is empty"
      : scopedSprintName
        ? `${scopedSprintName} is empty`
        : "No issues yet";
  const description = hasActiveFilters
    ? "Try removing a filter or clearing the search to see more."
    : scope === "backlog"
      ? "Issues you remove from a sprint land here."
      : scopedSprintName
        ? "Add issues to this sprint from the issue dialog."
        : "Create your first issue to start filling the board.";

  return (
    <div className="rounded-lg border border-hairline bg-card">
      <Empty>
        <EmptyMedia variant="icon">
          <FolderKanbanIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyContent>
          <EmptyHeader>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
          </EmptyHeader>
          {hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={onReset}>
              Clear filters
            </Button>
          ) : isEmptyScope ? (
            <Button variant="outline" size="sm" onClick={onCreate}>
              <PlusIcon aria-hidden="true" />
              New issue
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
