import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { AlertCircleIcon, BookmarkIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import type { IssueCacheFilters } from "../../issues/queries/use-issues";
import type { SavedView, ViewFilters } from "../api/views-api";
import {
  useCreateView,
  useDeleteView,
  useUpdateView,
  useViews,
} from "../queries/use-views";

interface ViewsMenuProps {
  workspaceSlug: string;
  /** The board's currently active filter set (its controls' state). */
  currentFilters: IssueCacheFilters;
  /** Applies a saved view's filters to the board. */
  onApply: (filters: ViewFilters) => void;
  /** The signed-in user's id; used to gate per-view edit/delete. */
  currentUserId: string;
  /** True for admins/owners, who may manage shared views. */
  isManager: boolean;
}

/**
 * The board's saved-view menu (roadmap #18). Lists the workspace's views (own
 * + shared), applies a view's filters to the board when picked, and offers
 * "Save current filters…" plus per-view rename/delete (owner, or admin/owner
 * for shared views — the backend enforces the same guard). Sprint `scope` is
 * intentionally not part of a saved view's filters.
 */
export function ViewsMenu({
  workspaceSlug,
  currentFilters,
  onApply,
  currentUserId,
  isManager,
}: ViewsMenuProps) {
  const { data: views, isPending } = useViews(workspaceSlug);
  const deleteMutation = useDeleteView(workspaceSlug);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<SavedView | null>(null);

  const canManage = (view: SavedView) =>
    view.ownerId === currentUserId || (view.shared && isManager);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5">
            <BookmarkIcon className="size-4" aria-hidden="true" />
            Views
            {views && views.length > 0 && (
              <span className="text-xs tabular-nums text-muted-foreground">
                {views.length}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>Saved views</DropdownMenuLabel>
          {isPending ? (
            <div className="flex items-center justify-center py-3">
              <Spinner className="size-4" />
            </div>
          ) : views && views.length > 0 ? (
            views.map((view) => (
              <div
                key={view.id}
                className="group flex items-center justify-between gap-1 rounded-sm px-1"
              >
                <button
                  type="button"
                  className="min-w-0 flex-1 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                  onClick={() => onApply(view.filters)}
                >
                  <span className="block truncate font-medium">
                    {view.name}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    {view.shared && (
                      <Badge variant="outline" className="px-1 text-[10px]">
                        Shared
                      </Badge>
                    )}
                    {Object.keys(view.filters).length === 0
                      ? "All issues"
                      : `${Object.keys(view.filters).length} filter${
                          Object.keys(view.filters).length === 1 ? "" : "s"
                        }`}
                  </span>
                </button>
                {canManage(view) && (
                  <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Rename ${view.name}`}
                      onClick={() => setEditing(view)}
                    >
                      <PencilIcon className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Delete ${view.name}`}
                      onClick={() => {
                        deleteMutation.mutate(view.id, {
                          onSuccess: () =>
                            toast.success(`Deleted view "${view.name}"`),
                          onError: (error) =>
                            toast.error(
                              error instanceof Error
                                ? error.message
                                : "Failed to delete view.",
                            ),
                        });
                      }}
                    >
                      <Trash2Icon className="size-3.5" aria-hidden="true" />
                    </Button>
                  </span>
                )}
              </div>
            ))
          ) : (
            <p className="px-2 py-2 text-sm text-muted-foreground">
              No saved views yet.
            </p>
          )}
          <DropdownMenuSeparator />
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
            onClick={() => setSaving(true)}
          >
            <PlusIcon className="size-4" aria-hidden="true" />
            Save current filters…
          </button>
        </DropdownMenuContent>
      </DropdownMenu>

      <SaveViewDialog
        workspaceSlug={workspaceSlug}
        currentFilters={currentFilters}
        open={saving}
        onOpenChange={(open) => {
          setSaving(open);
          if (!open) setEditing(null);
        }}
      />

      {editing && (
        <SaveViewDialog
          workspaceSlug={workspaceSlug}
          currentFilters={currentFilters}
          editing={editing}
          open
          onOpenChange={() => setEditing(null)}
        />
      )}
    </>
  );
}

interface SaveViewDialogProps {
  workspaceSlug: string;
  currentFilters: IssueCacheFilters;
  /** When set, the dialog edits this view instead of creating one. */
  editing?: SavedView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function SaveViewDialog({
  workspaceSlug,
  currentFilters,
  editing,
  open,
  onOpenChange,
}: SaveViewDialogProps) {
  const createMutation = useCreateView(workspaceSlug);
  const updateMutation = useUpdateView(workspaceSlug);
  const isEditing = editing !== undefined;

  const initialName = editing?.name ?? "";
  const initialShared = editing?.shared ?? false;
  const [name, setName] = useState(initialName);
  const [shared, setShared] = useState(initialShared);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const filtersFromBoard = useMemo<ViewFilters>(() => {
    const next: ViewFilters = {};
    if (currentFilters.search) next.search = currentFilters.search;
    if (currentFilters.priority) next.priority = currentFilters.priority;
    if (currentFilters.type) next.type = currentFilters.type;
    if (currentFilters.assigneeId) next.assigneeId = currentFilters.assigneeId;
    if (currentFilters.labelId) next.labelId = currentFilters.labelId;
    if (currentFilters.status) next.status = currentFilters.status;
    if (currentFilters.dueAfter) next.dueAfter = currentFilters.dueAfter;
    if (currentFilters.dueBefore) next.dueBefore = currentFilters.dueBefore;
    if (currentFilters.estimateMin !== undefined)
      next.estimateMin = currentFilters.estimateMin;
    if (currentFilters.estimateMax !== undefined)
      next.estimateMax = currentFilters.estimateMax;
    return next;
  }, [currentFilters]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setName("");
      setShared(false);
      setErrorMessage(null);
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMessage("View name is required.");
      return;
    }

    try {
      if (isEditing) {
        await updateMutation.mutateAsync({
          viewId: editing!.id,
          input: { name: trimmed, shared },
        });
        toast.success(`Updated view "${trimmed}"`);
      } else {
        await createMutation.mutateAsync({
          name: trimmed,
          shared,
          filters: filtersFromBoard,
        });
        toast.success(`Saved view "${trimmed}"`);
      }
      handleOpenChange(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save view.",
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Rename view" : "Save current filters"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update this saved view's name or visibility."
              : `Save the board's current filters as a reusable view (${Object.keys(filtersFromBoard).length} filter${
                  Object.keys(filtersFromBoard).length === 1 ? "" : "s"
                } included).`}
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          {errorMessage && (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="view-name">Name</Label>
            <Input
              id="view-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. My backlog"
              maxLength={80}
              autoFocus
            />
          </div>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="block font-medium">Shared with the workspace</span>
              <span className="text-xs text-muted-foreground">
                Anyone in the workspace can see and apply this view.
              </span>
            </span>
            <Switch checked={shared} onCheckedChange={setShared} />
          </label>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner className="size-4" />}
              {isEditing ? "Save changes" : "Save view"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}