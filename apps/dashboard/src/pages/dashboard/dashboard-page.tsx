import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { PlusIcon, AlertCircleIcon, FolderKanbanIcon, UsersIcon, TagIcon } from "lucide-react";
import { Link } from "react-router";
import { useWorkspaces } from "../../features/workspaces/queries/use-workspaces";
import type { WorkspaceSummary } from "../../features/workspaces/api/workspaces-api";

export function DashboardPage() {
  const { data: workspaces, isPending, isError, error, refetch } = useWorkspaces();

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Your workspaces at a glance.</p>
        </div>
        <Button asChild variant={'pill'} size={'lg'}>
          <Link to="/workspaces/new">
            <PlusIcon aria-hidden="true" />
            New workspace
          </Link>
        </Button>
      </header>

      {isPending && <WorkspacesSkeleton />}

      {isError && (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{error instanceof Error ? error.message : "Failed to load workspaces."}</span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isPending && !isError && (workspaces?.length ?? 0) === 0 && <WorkspacesEmptyState />}

      {!isPending && !isError && (workspaces?.length ?? 0) > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces?.map((workspace) => (
            <WorkspaceCard key={workspace.id} workspace={workspace} />
          ))}
        </div>
      )}
    </div>
  );
}

function WorkspacesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <Card key={index}>
          <CardHeader className="gap-3">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function WorkspacesEmptyState() {
  return (
    <Empty>
      <EmptyMedia variant="icon">
        <FolderKanbanIcon aria-hidden="true" />
      </EmptyMedia>
      <EmptyContent>
        <EmptyHeader>
          <EmptyTitle>No workspaces yet</EmptyTitle>
          <EmptyDescription>
            Create a workspace to start tracking issues with your team.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link to="/workspaces/new">
            <PlusIcon aria-hidden="true" />
            New workspace
          </Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function WorkspaceCard({ workspace }: { workspace: WorkspaceSummary }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FolderKanbanIcon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{workspace.name}</span>
        </CardTitle>
        <CardDescription className="flex items-center gap-1 truncate">
          <TagIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{workspace.slug}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-2">
        <Badge variant="outline" className="capitalize">
          {workspace.role}
        </Badge>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <UsersIcon className="h-3.5 w-3.5" aria-hidden="true" />
          Joined {new Date(workspace.joinedAt).toLocaleDateString()}
        </span>
      </CardContent>
    </Card>
  );
}