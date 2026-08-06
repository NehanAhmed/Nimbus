import { useQuery } from "@tanstack/react-query";
import type { UserResponse } from "@nimbus/types/types/auth.js";
import { fetchProfile } from "../api/auth-api";
import { authQueryKeys } from "./query-keys";

/**
 * The session bootstrap. `retry: false` is essential — a 401 (logged out) must
 * settle as `isError` immediately instead of re-hitting the API. The data type
 * includes `null` so the auth layer can mark the session as signed-out in the
 * cache without triggering a refetch.
 */
export function useProfile() {
  return useQuery<UserResponse | null>({
    queryKey: authQueryKeys.profile,
    queryFn: fetchProfile,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
