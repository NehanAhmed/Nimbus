import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircleIcon, Link2Icon, LockIcon, PlusIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  IssueLinkEntry,
  IssueLinkGroups,
} from "../../features/issues/api/links-api";
import { formatIssueKey } from "../../lib/format";
import { useDebounce } from "../../lib/use-debounce";
import { useIssues } from "../../features/issues/queries/use-issues";
import {
  useCreateIssueLink,
  useDeleteIssueLink,
  useIssueLinks,
} from "../../features/issues/queries/use-issue-links";

/** A link-type as the user picks it; `blocked_by` is normalized server-side. */
type PickableLinkType = "blocked_by" | "blocks" | "related" | "duplicates";

const LINK_TYPE_OPTIONS: { value: PickableLinkType; label: string }[] = [
  { value: "blocks", label: "Blocks" },
  { value: "blocked_by", label: "Blocked by" },
  { value: "related", label: "Related to" },
  { value: "duplicates", label: "Duplicates" },
];

const GROUP_LABEL: Record<keyof IssueLinkGroups, string> = {
  blockedBy: "Blocked by",
  blocks: "Blocks",
  related: "Related",
  duplicates: "Duplicates",
};

const GROUP_HINT: Record<keyof IssueLinkGroups, string> = {
  blockedBy: "Issues blocking this one",
  blocks: "Issues this one blocks",
  related: "Issues related to this one",
  duplicates: "Issues this one duplicates",
};

interface DependenciesPanelProps {
  workspaceSlug: string;
  issueId: string;
  /** The id of the signed-in user; used to allow link removal by its creator. */
  currentUserId: string;
  /** True for admins/owners, who may remove any link. */
  isManager: boolean;
}

/**
 * The issue's dependency links, grouped by direction (blockedBy / blocks /
 * related / duplicates). Members can add links to any workspace issue; a link
 * can be removed by its creator or by an admin/owner (the backend enforces the
 * same guard).
 */
export function DependenciesPanel({
  workspaceSlug,
  issueId,
  currentUserId,
  isManager,
}: DependenciesPanelProps) {
  const { data, isPending, isError, error, refetch } = useIssueLinks(
    workspaceSlug,
    issueId,
  );
  const [adding, setAdding] = useState(false);

  if (isError) {
    return (
      <Card>
        <CardContent className="p-5">
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>
                {error instanceof Error
                  ? error.message
                  : "Failed to load dependencies."}
              </span>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <Link2Icon className="size-4 text-muted-foreground" aria-hidden="true" />
            Dependencies
          </h2>
          {!adding && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-muted-foreground"
              onClick={() => setAdding(true)}
            >
              <PlusIcon className="size-3.5" aria-hidden="true" />
              Add
            </Button>
          )}
        </div>

        {isPending ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : data ? (
          <>
            <div className="flex flex-col gap-4">
              {(Object.keys(GROUP_LABEL) as (keyof IssueLinkGroups)[]).map(
                (group) => (
                  <LinkGroup
                    key={group}
                    label={GROUP_LABEL[group]}
                    hint={GROUP_HINT[group]}
                    entries={data[group]}
                    workspaceSlug={workspaceSlug}
                    sourceIssueId={issueId}
                    currentUserId={currentUserId}
                    isManager={isManager}
                  />
                ),
              )}
            </div>
            {adding && (
              <AddLinkForm
                workspaceSlug={workspaceSlug}
                issueId={issueId}
                groups={data}
                onDone={() => setAdding(false)}
              />
            )}
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

interface LinkGroupProps {
  label: string;
  hint: string;
  entries: IssueLinkEntry[];
  workspaceSlug: string;
  /** The id of the issue whose panel this is; it is the source of all links. */
  sourceIssueId: string;
  currentUserId: string;
  isManager: boolean;
}

function LinkGroup({
  label,
  hint,
  entries,
  workspaceSlug,
  sourceIssueId,
  currentUserId,
  isManager,
}: LinkGroupProps) {
  const deleteLink = useDeleteIssueLink(workspaceSlug);
  const [removingId, setRemovingId] = useState<string | null>(null);

  return (
    <section className="flex flex-col gap-1.5" aria-label={label}>
      <div className="flex items-center gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {entries.length}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground/60">None</p>
      ) : (
        <ul className="flex flex-col">
          {entries.map((entry) => {
            const canRemove =
              entry.createdById === currentUserId || isManager;
            const removing = removingId === entry.linkId;
            return (
              <li
                key={entry.linkId}
                className="group flex items-center justify-between gap-2 border-b border-hairline py-1.5 text-sm last:border-b-0"
              >
                {entry.issue ? (
                  <Link
                    to={`/workspaces/${workspaceSlug}/issues/${entry.issue.id}`}
                    className="min-w-0 flex-1 truncate font-medium hover:underline"
                  >
                    <span className="text-muted-foreground">
                      {formatIssueKey(entry.issue.number)}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    {entry.issue.title}
                  </Link>
                ) : (
                  <span className="flex-1 truncate text-muted-foreground">
                    Removed issue
                  </span>
                )}
                {canRemove && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove ${label} link`}
                    disabled={removing}
                    onClick={() => {
                      setRemovingId(entry.linkId);
                      void deleteLink
                        .mutateAsync({
                          issueId: sourceIssueId,
                          linkId: entry.linkId,
                        })
                        .finally(() => setRemovingId(null));
                    }}
                    className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    {removing ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      <XIcon className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

interface AddLinkFormProps {
  workspaceSlug: string;
  issueId: string;
  groups: IssueLinkGroups;
  onDone: () => void;
}

function AddLinkForm({ workspaceSlug, issueId, groups, onDone }: AddLinkFormProps) {
  const [type, setType] = useState<PickableLinkType>("blocks");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 250);
  const { data: searchData, isPending: isSearchPending } = useIssues(
    workspaceSlug,
    debouncedSearch ? { search: debouncedSearch } : {},
  );
  const createLink = useCreateIssueLink(workspaceSlug);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const candidates = useMemo(() => {
    const pages = searchData?.pages ?? [];
    const linked = new Set<string>();
    if (type === "blocked_by") {
      for (const entry of groups.blockedBy) if (entry.issue) linked.add(entry.issue.id);
    } else if (type === "blocks") {
      for (const entry of groups.blocks) if (entry.issue) linked.add(entry.issue.id);
    } else if (type === "related") {
      for (const entry of groups.related) if (entry.issue) linked.add(entry.issue.id);
    } else {
      for (const entry of groups.duplicates) if (entry.issue) linked.add(entry.issue.id);
    }
    return pages
      .flatMap((page) => page.items)
      .filter((issue) => issue.id !== issueId && !linked.has(issue.id))
      .slice(0, 8);
  }, [searchData, type, groups, issueId]);

  async function handleSubmit() {
    if (!selected) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await createLink.mutateAsync({ issueId, input: { targetIssueId: selected, type } });
      onDone();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to add link.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-2 border-t border-hairline pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <Select value={type} onValueChange={(value) => setType(value as PickableLinkType)}>
        <SelectTrigger size="sm" className="w-full" aria-label="Link type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LINK_TYPE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <input
        type="search"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setSelected(null);
        }}
        placeholder="Search issues…"
        className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />

      <div className="flex max-h-44 flex-col gap-1 overflow-y-auto">
        {isSearchPending ? (
          <p className="px-1 py-2 text-center text-xs text-muted-foreground">
            Searching…
          </p>
        ) : candidates.length === 0 ? (
          <p className="px-1 py-2 text-center text-xs text-muted-foreground">
            No issues match.
          </p>
        ) : (
          candidates.map((issue) => {
            const isSelected = selected === issue.id;
            return (
              <button
                key={issue.id}
                type="button"
                onClick={() => setSelected(issue.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm",
                  isSelected
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-accent/60",
                )}
              >
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {formatIssueKey(issue.number)}
                </span>
                <span className="truncate">{issue.title}</span>
              </button>
            );
          })
        )}
      </div>

      {errorMessage && (
        <p className="text-xs text-destructive" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDone}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!selected || submitting}>
          {submitting && <Spinner className="size-3.5" />}
          Add link
        </Button>
      </div>
    </form>
  );
}

/** Small badge shown when an issue is currently blocked by another issue. */
export function BlockedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-destructive/40 px-2 py-0.5 text-xs font-medium text-destructive",
        className,
      )}
    >
      <LockIcon className="size-3" aria-hidden="true" />
      Blocked
    </span>
  );
}