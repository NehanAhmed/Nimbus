import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  AcceptInviteInput,
  LoginInput,
  RegisterInput,
  UserResponse,
} from "@nimbus/types/types/auth.js";
import { SESSION_EXPIRED_EVENT } from "../../lib/api";
import { authQueryKeys } from "./queries/query-keys";
import { useProfile } from "./queries/use-profile";
import { useLogin } from "./queries/use-login";
import { useRegister } from "./queries/use-register";
import { useLogout } from "./queries/use-logout";
import { acceptInvite, type AcceptInviteResult } from "./api/auth-api";
import { consumeAuthRedirect } from "../../lib/redirect";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  /** The current user, or `null` while signed out. */
  user: UserResponse | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<UserResponse>;
  register: (input: RegisterInput) => Promise<UserResponse>;
  /**
   * Completes an email workspace invite: sets the password, verifies the
   * email, and joins the workspace. The API establishes the session, so this
   * behaves like `login` (clears stale caches, seeds the profile). Resolves
   * with the new user and the membership, which the accept page uses to
   * navigate to the joined workspace.
   */
  acceptInvite: (input: AcceptInviteInput) => Promise<AcceptInviteResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Single source of truth for session state. The profile query is the session
 * bootstrap; login/register seed it from their responses and logout clears it.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const profileQuery = useProfile();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const logoutMutation = useLogout();

  // Tracks whether a session has ever been seen so the "session expired" toast
  // is reserved for mid-session invalidation, not the initial logged-out boot.
  const hasHadSessionRef = useRef(false);

  useEffect(() => {
    if (profileQuery.data) {
      hasHadSessionRef.current = true;
    }
  }, [profileQuery.data]);

  /** Drops every non-auth cache (workspaces, ...) so a new session starts clean. */
  const clearSessionCaches = useCallback(() => {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== "auth",
    });
  }, [queryClient]);

  // A 401 whose refresh also failed means the session was revoked mid-flight
  // (e.g. refresh-token reuse detection). Mark the profile signed-out so the
  // route guards bounce to the login page.
  useEffect(() => {
    const onSessionExpired = () => {
      if (!hasHadSessionRef.current) return;
      toast.error("Your session has expired. Please sign in again.");
      queryClient.setQueryData(authQueryKeys.profile, null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
  }, [queryClient]);

  const login = useCallback(
    async (input: LoginInput) => {
      clearSessionCaches();
      const user = await loginMutation.mutateAsync(input);
      hasHadSessionRef.current = true;
      return user;
    },
    [loginMutation, clearSessionCaches],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      clearSessionCaches();
      // Registration does not create a session (the account is unverified and
      // the API sets no cookies), so no session marker is set here — the user
      // stays unauthenticated until they verify and sign in.
      return registerMutation.mutateAsync(input);
    },
    [registerMutation, clearSessionCaches],
  );

  // Accepting an invite establishes a session for the provisioned account, so
  // this mirrors `login`: drop any previous session's caches and seed the
  // profile from the response.
  const acceptInviteSession = useCallback(
    async (input: AcceptInviteInput) => {
      clearSessionCaches();
      const result = await acceptInvite(input);
      queryClient.setQueryData(authQueryKeys.profile, result.user);
      hasHadSessionRef.current = true;
      return result;
    },
    [queryClient, clearSessionCaches],
  );

  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync();
    } finally {
      consumeAuthRedirect();
      clearSessionCaches();
      queryClient.setQueryData(authQueryKeys.profile, null);
      hasHadSessionRef.current = false;
    }
  }, [logoutMutation, clearSessionCaches, queryClient]);

  const status: AuthStatus = profileQuery.isPending
    ? "loading"
    : profileQuery.data
      ? "authenticated"
      : "unauthenticated";

  const value = useMemo<AuthContextValue>(
    () => ({
      user: profileQuery.data ?? null,
      status,
      isAuthenticated: status === "authenticated",
      login,
      register,
      acceptInvite: acceptInviteSession,
      logout,
    }),
    [profileQuery.data, status, login, register, acceptInviteSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
