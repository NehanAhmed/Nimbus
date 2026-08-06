import { useMutation } from "@tanstack/react-query";
import { changePassword } from "../api/auth-api";

/**
 * Changes the signed-in user's password. The API revokes the session and
 * clears the auth cookies on success, so the caller must clear the session
 * cache and bounce the user to the login page.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: changePassword,
  });
}
