import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeAvatar, uploadAvatar } from "../api/auth-api";
import { authQueryKeys } from "./query-keys";
import type { UserResponse } from "@nimbus/types/types/auth.js";

/**
 * Shared success handling for avatar mutations: writes the new `avatarUrl`
 * into the cached profile (so the sidebar updates instantly) and invalidates
 * every workspace-keyed query (members, issues, comments, activity) so avatars
 * render there on next fetch. Broad invalidation is fine — avatar changes are
 * rare and the refetch is cheap relative to the image-service round-trip that
 * just happened.
 */
function useAvatarInvalidation() {
  const queryClient = useQueryClient();

  const applyAvatarUrl = (avatarUrl: string | null) => {
    queryClient.setQueryData<UserResponse | undefined>(
      authQueryKeys.profile,
      (current) => (current ? { ...current, avatarUrl } : current),
    );
    queryClient.invalidateQueries({ queryKey: ["workspaces"] });
  };

  return { applyAvatarUrl };
}

/** `POST /auth/me/avatar` — uploads a new avatar for the signed-in user. */
export function useUploadAvatar() {
  const { applyAvatarUrl } = useAvatarInvalidation();

  return useMutation({
    mutationFn: uploadAvatar,
    onSuccess: (result) => applyAvatarUrl(result.avatarUrl),
  });
}

/** `DELETE /auth/me/avatar` — removes the signed-in user's avatar. */
export function useRemoveAvatar() {
  const { applyAvatarUrl } = useAvatarInvalidation();

  return useMutation({
    mutationFn: removeAvatar,
    onSuccess: (result) => applyAvatarUrl(result.avatarUrl),
  });
}
