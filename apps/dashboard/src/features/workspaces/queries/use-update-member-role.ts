import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkspaceMember } from "../api/members-api";
import { updateMemberRole } from "../api/members-api";
import { workspaceQueryKeys } from "./query-keys";

interface UpdateMemberRoleVariables {
  workspaceSlug: string;
  userId: string;
  role: "admin" | "member";
}

/**
 * Changes a member's role and applies it to the members cache in place. The
 * caller's own role never changes through this endpoint (the owner is
 * untouchable and no one outranks themselves), so no other caches are touched.
 */
export function useUpdateMemberRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, userId, role }: UpdateMemberRoleVariables) =>
      updateMemberRole(workspaceSlug, userId, role),
    onSuccess: (updated, { workspaceSlug }) => {
      queryClient.setQueryData<WorkspaceMember[]>(
        workspaceQueryKeys.members(workspaceSlug),
        (current) =>
          current?.map((member) =>
            member.id === updated.userId
              ? { ...member, role: updated.role }
              : member,
          ),
      );
    },
  });
}
