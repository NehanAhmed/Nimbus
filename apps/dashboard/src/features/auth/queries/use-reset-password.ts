import { useMutation } from "@tanstack/react-query";
import { resetPassword } from "../api/auth-api";

/**
 * Sets a new password from the reset-link token. The API revokes sessions
 * server-side, so on success the caller should route to the sign-in page.
 */
export function useResetPassword() {
  return useMutation({ mutationFn: resetPassword });
}
