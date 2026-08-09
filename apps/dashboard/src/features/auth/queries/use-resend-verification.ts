import { useMutation } from "@tanstack/react-query";
import { resendVerification } from "../api/auth-api";

/**
 * Reissues a verification email. Always resolves at the HTTP layer
 * (anti-enumeration) — the UI shows the same confirmation regardless.
 */
export function useResendVerification() {
  return useMutation({ mutationFn: resendVerification });
}
