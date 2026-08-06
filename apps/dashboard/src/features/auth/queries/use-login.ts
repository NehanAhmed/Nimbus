import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginUser } from "../api/auth-api";
import { authQueryKeys } from "./query-keys";

/**
 * Logs the user in and seeds the profile cache with the returned user so the
 * app flips to `authenticated` without an extra round-trip.
 */
export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginUser,
    onSuccess: (user) => {
      queryClient.setQueryData(authQueryKeys.profile, user);
    },
  });
}
