import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateProfile } from "../api/auth-api";
import { authQueryKeys } from "./query-keys";

/**
 * Updates the signed-in user's name and/or email and seeds the profile cache
 * with the response so the sidebar and profile page reflect the change without
 * a refetch round-trip.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (user) => {
      queryClient.setQueryData(authQueryKeys.profile, user);
    },
  });
}
