import { useMutation } from "@tanstack/react-query";
import { registerUser } from "../api/auth-api";

/**
 * Registers a new account. Registration does NOT establish a session — the API
 * sets no cookies for unverified accounts — so the profile cache must be left
 * untouched: the client stays unauthenticated and shows the check-your-inbox
 * step instead of entering the app.
 */
export function useRegister() {
  return useMutation({
    mutationFn: registerUser,
  });
}
