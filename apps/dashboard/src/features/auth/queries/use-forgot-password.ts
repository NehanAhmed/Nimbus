import { useMutation } from "@tanstack/react-query";
import { forgotPassword } from "../api/auth-api";

/**
 * Requests a password-reset email. Always resolves at the HTTP layer
 * (anti-enumeration) — the UI shows the same confirmation regardless.
 */
export function useForgotPassword() {
  return useMutation({ mutationFn: forgotPassword });
}
