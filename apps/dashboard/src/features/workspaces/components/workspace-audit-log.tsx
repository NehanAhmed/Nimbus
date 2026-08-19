import { useMemo } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { AlertCircleIcon, ScrollTextIcon } from "lucide-react";
import { formatRelativeTime } from "../../../lib/format";
import { useWorkspaceAudit } from "../queries/use-workspace-audit";
import type { WorkspaceAuditEntry } from "../api/audit-api";

/**
 * Admin/owner-gated workspace audit trail (roadmap #10). Renders the
 * paginated `GET /workspace/:ref/audit` feed newest-first, mirroring the
 * issue activity feed's visuals.
 */
export function WorkspaceAuditLog({ workspaceSlug }: { workspaceSlug: string }) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useWorkspaceAudit(workspaceSlug);

  const entries = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ScrollTextIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          Audit log
        </CardTitle>
        <CardDescription>
          A record of membership, invite, label, and workspace changes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isError && (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>
                {error instanceof Error
                  ? error.message
                  : "Failed to load the audit log."}
              </span>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {isPending && (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        )}

        {!isPending && !isError && entries.length === 0 && (
          <Empty>
            <EmptyMedia variant="icon">
              <ScrollTextIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyContent>
              <EmptyHeader>
                <EmptyTitle>No activity recorded</EmptyTitle>
                <EmptyDescription>
                  Workspace changes will show up here.
                </EmptyDescription>
              </EmptyHeader>
            </EmptyContent>
          </Empty>
        )}

        {!isPending && !isError && entries.length > 0 && (
          <div className="flex flex-col gap-3">
            <ol className="flex flex-col">
              {entries.map((entry) => (
                <AuditEntry key={entry.id} entry={entry} />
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
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AuditEntry({ entry }: { entry: WorkspaceAuditEntry }) {
  return (
    <li className="flex gap-3 border-b border-hairline py-3 last:border-b-0">
      <Avatar size="sm" className="mt-0.5">
        {entry.user.avatarUrl && (
          <AvatarImage src={entry.user.avatarUrl} alt={entry.user.name} />
        )}
        <AvatarFallback>{initials(entry.user.name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col gap-0.5 text-sm">
        <p className="text-foreground">{humanizeAudit(entry)}</p>
        <p className="text-xs text-muted-foreground">
          {formatRelativeTime(entry.createdAt)}
        </p>
      </div>
    </li>
  );
}

/** Human-readable sentence for an audit entry given its `action` + `meta`. */
function humanizeAudit(entry: WorkspaceAuditEntry): string {
  const actor = entry.user.name;
  const meta = entry.meta;

  switch (entry.action) {
    case "workspace_created":
      return `${actor} created this workspace`;
    case "workspace_renamed":
      return `${actor} renamed the workspace from "${meta?.from ?? "unknown"}" to "${meta?.to ?? "unknown"}"`;
    case "member_joined":
      return `${actor} joined the workspace`;
    case "member_role_changed":
      return `${actor} changed ${meta?.name ?? "a member"}'s role from ${roleLabel(meta?.from)} to ${roleLabel(meta?.to)}`;
    case "member_removed":
      return `${actor} removed ${meta?.name ?? "a member"} from the workspace`;
    case "invite_created":
      return `${actor} created a ${roleLabel(meta?.role)} invite`;
    case "invite_revoked":
      return `${actor} revoked a ${roleLabel(meta?.role)} invite`;
    case "label_deleted":
      return `${actor} deleted the label "${meta?.name ?? "unknown"}"`;
  }
}

/** Maps a role string from audit meta to a capitalized label, tolerating unknowns. */
function roleLabel(value: unknown): string {
  if (value === "owner" || value === "admin" || value === "member") {
    return value;
  }
  return typeof value === "string" && value.length > 0
    ? value.charAt(0).toUpperCase() + value.slice(1)
    : "unknown";
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
