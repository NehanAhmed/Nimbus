import { useMutation, useQueryClient } from "@tanstack/react-query";
import { registerUser } from "../api/auth-api";
import { authQueryKeys } from "./query-keys";

/**
 * Registers a new account. Registration establishes the session (cookies are
 * set by the API), so the profile cache is seeded with the new user directly.
 */
export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: registerUser,
    onSuccess: (user) => {
      queryClient.setQueryData(authQueryKeys.profile, user);
    },
  });
}
