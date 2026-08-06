import { Link, useParams } from "react-router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import {
  AlertCircleIcon,
  FolderKanbanIcon,
  Settings2Icon,
  TagIcon,
  UsersIcon,
} from "lucide-react";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";

export function WorkspaceDetailPage() {
  const { workspaceSlug } = useParams();
  const { data: workspace, isPending, isError, error, refetch } = useWorkspace(
    workspaceSlug,
  );

  return (
    <div className="flex flex-col gap-6">
      {isPending && <WorkspaceDetailSkeleton />}

      {isError && (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>
              {error instanceof Error ? error.message : "Failed to load workspace."}
            </span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isPending && !isError && workspace && (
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
            {(workspace.role === "admin" || workspace.role === "owner") && (
              <Button asChild variant="outline" size="lg">
                <Link to={`/workspaces/${workspace.slug}/settings`}>
                  <Settings2Icon className="size-4" aria-hidden="true" />
                  Settings
                </Link>
              </Button>
            )}
          </header>

          <Card>
            <CardContent className="p-0">
              <Empty>
                <EmptyMedia variant="icon">
                  <FolderKanbanIcon aria-hidden="true" />
                </EmptyMedia>
                <EmptyContent>
                  <EmptyHeader>
                    <EmptyTitle>Board coming soon</EmptyTitle>
                    <EmptyDescription>
                      Your kanban board will live here. We&apos;re still building it,
                      so check back soon.
                    </EmptyDescription>
                  </EmptyHeader>
                </EmptyContent>
              </Empty>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function WorkspaceDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72" />
      </header>
      <Card>
        <CardContent>
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}
