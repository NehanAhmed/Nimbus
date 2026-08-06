import { useMutation } from "@tanstack/react-query";
import { logoutUser } from "../api/auth-api";

/** Revokes the server-side refresh token and clears both auth cookies. */
export function useLogout() {
  return useMutation({
    mutationFn: logoutUser,
  });
}
