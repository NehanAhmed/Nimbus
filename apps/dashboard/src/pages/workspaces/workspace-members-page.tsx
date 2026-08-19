import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import type { WorkspaceRole } from "@nimbus/types/constants.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
  ArrowLeftIcon,
  CalendarDaysIcon,
  Link2Icon,
  MailIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import { ApiError } from "../../lib/api";
import { useAuth } from "../../features/auth/auth-context";
import type { WorkspaceMember } from "../../features/workspaces/api/members-api";
import type { WorkspaceInvite } from "../../features/workspaces/api/invites-api";
import { useRemoveMember } from "../../features/workspaces/queries/use-remove-member";
import { useUpdateMemberRole } from "../../features/workspaces/queries/use-update-member-role";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { useWorkspaceInvites } from "../../features/workspaces/queries/use-workspace-invites";
import { useWorkspaceMembers } from "../../features/workspaces/queries/use-workspace-members";
import { useRevokeInvite } from "../../features/workspaces/queries/use-revoke-invite";
import { CreateInviteDialog } from "./create-invite-dialog";

const ROLE_WEIGHT: Record<WorkspaceRole, number> = {
  member: 1,
  admin: 2,
  owner: 3,
};

/** Mirrors `outranks` in the API's rbac helper. */
function outranks(actor: WorkspaceRole, target: WorkspaceRole): boolean {
  return ROLE_WEIGHT[actor] > ROLE_WEIGHT[target];
}

export function WorkspaceMembersPage() {
  const { workspaceSlug } = useParams();
  const { user } = useAuth();

  const {
    data: workspace,
    isPending: isWorkspacePending,
    isError: isWorkspaceError,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceSlug);
  const {
    data: members,
    isPending: isMembersPending,
    isError: isMembersError,
    error: membersError,
    refetch: refetchMembers,
  } = useWorkspaceMembers(workspaceSlug);

  const canManageInvites = Boolean(
    workspace &&
      (workspace.role === "admin" || workspace.role === "owner"),
  );
  const {
    data: invites,
    isPending: isInvitesPending,
    isError: isInvitesError,
    refetch: refetchInvites,
  } = useWorkspaceInvites(canManageInvites ? workspaceSlug : undefined);

  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      {isWorkspacePending && <MembersPageSkeleton />}

      {isWorkspaceError && (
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
      )}

      {!isWorkspacePending && !isWorkspaceError && workspace && (
        <>
          <header className="flex flex-col gap-1">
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
              Members
            </h1>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <UsersIcon className="size-3.5" aria-hidden="true" />
              {members?.length ?? workspace.memberCount}{" "}
              {(members?.length ?? workspace.memberCount) === 1
                ? "member"
                : "members"}{" "}
              in {workspace.name}
            </p>
          </header>

          {isMembersError && (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>
                  {membersError instanceof Error
                    ? membersError.message
                    : "Failed to load members."}
                </span>
                <Button variant="outline" size="sm" onClick={() => refetchMembers()}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!isMembersError && (
            <MembersCard
              workspaceSlug={workspace.slug}
              actorRole={workspace.role}
              selfId={user?.id}
              members={members}
              isPending={isMembersPending}
            />
          )}

          {canManageInvites && (
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <CardTitle className="flex items-center gap-2">
                    <Link2Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                    Invites
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Share a link to add someone to this workspace.
                  </p>
                </div>
                <Button
                  variant="pill"
                  size="lg"
                  onClick={() => setInviteDialogOpen(true)}
                >
                  <UserPlusIcon aria-hidden="true" />
                  New invite
                </Button>
              </CardHeader>
              <CardContent>
                {isInvitesError && (
                  <Alert variant="destructive">
                    <AlertCircleIcon aria-hidden="true" />
                    <AlertDescription className="flex items-center justify-between gap-3">
                      <span>Failed to load invites.</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetchInvites()}
                      >
                        Try again
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                {!isInvitesError && isInvitesPending && <InvitesSkeleton />}

                {!isInvitesError && !isInvitesPending && (invites?.length ?? 0) === 0 && (
                  <Empty className="border-0">
                    <EmptyMedia variant="icon">
                      <Link2Icon aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyContent>
                      <EmptyHeader>
                        <EmptyTitle>No pending invites</EmptyTitle>
                        <EmptyDescription>
                          Create an invite link to let someone join this workspace.
                        </EmptyDescription>
                      </EmptyHeader>
                    </EmptyContent>
                  </Empty>
                )}

                {!isInvitesError &&
                  !isInvitesPending &&
                  (invites?.length ?? 0) > 0 && (
                    <InvitesList
                      workspaceSlug={workspace.slug}
                      invites={invites!}
                    />
                  )}
              </CardContent>
            </Card>
          )}

          <CreateInviteDialog
            workspaceSlug={workspace.slug}
            canCreateAdminInvite={workspace.role === "owner"}
            open={inviteDialogOpen}
            onOpenChange={setInviteDialogOpen}
          />
        </>
      )}
    </div>
  );
}

interface MembersCardProps {
  workspaceSlug: string;
  actorRole: WorkspaceRole;
  selfId?: string;
  members: WorkspaceMember[] | undefined;
  isPending: boolean;
}

function MembersCard({
  workspaceSlug,
  actorRole,
  selfId,
  members,
  isPending,
}: MembersCardProps) {
  if (isPending) {
    return <MembersTableSkeleton />;
  }

  if (!members || members.length === 0) {
    return (
      <Card>
        <CardContent>
          <Empty className="border-0">
            <EmptyMedia variant="icon">
              <UsersIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyContent>
              <EmptyHeader>
                <EmptyTitle>No members</EmptyTitle>
                <EmptyDescription>
                  This workspace has no members yet.
                </EmptyDescription>
              </EmptyHeader>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <ul className="divide-y divide-border">
          {members.map((member) => (
            <MemberRow
              key={member.id}
              workspaceSlug={workspaceSlug}
              actorRole={actorRole}
              selfId={selfId}
              member={member}
            />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

interface MemberRowProps {
  workspaceSlug: string;
  actorRole: WorkspaceRole;
  selfId?: string;
  member: WorkspaceMember;
}

function MemberRow({
  workspaceSlug,
  actorRole,
  selfId,
  member,
}: MemberRowProps) {
  const updateRoleMutation = useUpdateMemberRole();
  const removeMutation = useRemoveMember();
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const isSelf = member.id === selfId;
  const isOwnerRow = member.role === "owner";
  // Only the owner can change roles: anyone else either lacks permission
  // (admin → admin forbidden) or has nothing useful to set (admin → member).
  const canEditRole =
    actorRole === "owner" && !isSelf && !isOwnerRow;
  const canRemove =
    !isSelf &&
    !isOwnerRow &&
    (actorRole === "admin" || actorRole === "owner") &&
    outranks(actorRole, member.role);

  const roleUpdating =
    updateRoleMutation.isPending &&
    updateRoleMutation.variables?.userId === member.id;
  const removing =
    removeMutation.isPending && removeMutation.variables?.userId === member.id;

  async function handleRoleChange(role: "admin" | "member") {
    if (role === member.role) return;
    try {
      await updateRoleMutation.mutateAsync({
        workspaceSlug,
        userId: member.id,
        role,
      });
      toast.success(`${member.name}'s role updated.`);
    } catch (error) {
      toast.error(memberActionError(error));
    }
  }

  async function handleRemove() {
    try {
      await removeMutation.mutateAsync({ workspaceSlug, userId: member.id });
      toast.success(`${member.name} removed from the workspace.`);
    } catch (error) {
      toast.error(memberActionError(error));
    }
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar className="shrink-0">
          {member.avatarUrl && (
            <AvatarImage src={member.avatarUrl} alt={member.name} />
          )}
          <AvatarFallback>{initials(member.name)}</AvatarFallback>
        </Avatar>
        <div className="grid min-w-0 gap-0.5">
          <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
            <span className="truncate">{member.name}</span>
            {isSelf && (
              <Badge variant="secondary" className="font-normal">
                you
              </Badge>
            )}
          </p>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <MailIcon className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{member.email}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {canEditRole ? (
          <Select
            value={member.role}
            onValueChange={(value) =>
              handleRoleChange(value as "admin" | "member")
            }
            disabled={roleUpdating}
          >
            <SelectTrigger size="sm" aria-label={`Change ${member.name}'s role`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          <Badge variant="outline" className="capitalize">
            {member.role}
          </Badge>
        )}

        <span className="flex items-center gap-1 text-xs text-ink-faint">
          <CalendarDaysIcon className="size-3" aria-hidden="true" />
          Joined {formatDate(member.joinedAt)}
        </span>

        {canRemove && (
          <AlertDialog open={confirmRemoveOpen} onOpenChange={setConfirmRemoveOpen}>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                aria-label={`Remove ${member.name}`}
                disabled={removing}
              >
                {removing ? (
                  <Spinner className="size-4" />
                ) : (
                  <Trash2Icon className="size-4" aria-hidden="true" />
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent size="sm">
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {member.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  They will lose access to this workspace immediately. You can
                  invite them back later.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={removing}
                  onClick={() => void handleRemove()}
                >
                  {removing && <Spinner className="size-4" />}
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </li>
  );
}

function InvitesList({
  workspaceSlug,
  invites,
}: {
  workspaceSlug: string;
  invites: WorkspaceInvite[];
}) {
  return (
    <ul className="divide-y divide-border">
      {invites.map((invite) => (
        <InviteRow key={invite.id} workspaceSlug={workspaceSlug} invite={invite} />
      ))}
    </ul>
  );
}

function InviteRow({
  workspaceSlug,
  invite,
}: {
  workspaceSlug: string;
  invite: WorkspaceInvite;
}) {
  const revokeMutation = useRevokeInvite();
  const [confirmRevokeOpen, setConfirmRevokeOpen] = useState(false);

  const isExpired = new Date(invite.expiresAt).getTime() <= Date.now();
  const revoking =
    revokeMutation.isPending && revokeMutation.variables?.inviteId === invite.id;

  async function handleRevoke() {
    try {
      await revokeMutation.mutateAsync({
        workspaceSlug,
        inviteId: invite.id,
      });
      toast.success("Invite revoked.");
    } catch (error) {
      toast.error(inviteActionError(error));
    }
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
          <span className="capitalize">{invite.role}</span>
          {invite.email && (
            <span className="truncate text-muted-foreground">
              {invite.email}
            </span>
          )}
          {isExpired && (
            <Badge variant="destructive" className="font-normal">
              expired
            </Badge>
          )}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {invite.email ? "Invited by" : "Invite link created by"}{" "}
          {invite.createdBy.name} on {formatDate(invite.createdAt)}
        </p>
      </div>

      <span className="flex items-center gap-1 text-xs text-ink-faint">
        <CalendarDaysIcon className="size-3" aria-hidden="true" />
        {isExpired
          ? `Expired ${formatDate(invite.expiresAt)}`
          : `Expires ${formatDate(invite.expiresAt)}`}
      </span>

      <AlertDialog open={confirmRevokeOpen} onOpenChange={setConfirmRevokeOpen}>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={revoking}
          >
            {revoking && <Spinner className="size-4" />}
            Revoke
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this invite?</AlertDialogTitle>
            <AlertDialogDescription>
              The invite link will stop working immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={revoking}
              onClick={() => void handleRevoke()}
            >
              {revoking && <Spinner className="size-4" />}
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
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

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function memberActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "You don't have permission to do that.";
    }
    if (error.status === 404) {
      return "This member no longer exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Something went wrong. Please try again.";
}

function inviteActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This invite no longer exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Something went wrong. Please try again.";
}

function MembersPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </header>
      <MembersTableSkeleton />
    </div>
  );
}

function MembersTableSkeleton() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-8 w-24" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function InvitesSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  );
}
