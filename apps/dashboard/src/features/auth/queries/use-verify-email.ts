import { useMutation } from "@tanstack/react-query";
import { verifyEmail } from "../api/auth-api";

/**
 * Consumes the one-time token from the verification email link and marks the
 * account verified. Success seeds the profile cache if the user is signed in.
 */
export function useVerifyEmail() {
  return useMutation({ mutationFn: verifyEmail });
}
