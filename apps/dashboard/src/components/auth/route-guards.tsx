import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "../../features/auth/auth-context";
import {
  rememberAuthRedirect,
  rememberInviteContext,
  restoreLocation,
} from "../../lib/redirect";

/**
 * Wraps protected pages. While the session is bootstrapping a loader is shown;
 * once signed out the user is redirected to the login page (remembering where
 * they were headed so login can restore it).
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  // Persist the full requested URL + invite context synchronously during render
  // so it survives the auth chain (login → register → verify-email → login).
  // Doing this at render time (not in an effect) guarantees it runs before the
  // redirect, even under StrictMode double-mount.
  if (status === "unauthenticated") {
    rememberAuthRedirect(restoreLocation(location));
    // Also persist invite context if this is a /join link
    const params = new URLSearchParams(location.search);
    const inviteId = params.get("inviteId");
    const token = params.get("token");
    if (inviteId && token) {
      rememberInviteContext(inviteId, token);
    }
  }

  if (status === "loading") {
    return <FullScreenLoader />;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  return children;
}

/**
 * Wraps auth-only pages. Signed-in visitors see the page (no auto-navigate).
 * LoginPage handles post-auth navigation to avoid races with the auth state flip.
 */
export function PublicOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();

  if (status === "loading") {
    return <FullScreenLoader />;
  }

  // When authenticated, just render the page. LoginPage.handleSubmit will
  // navigate to the correct destination after successful auth, using the
  // stored redirect/invite context. This avoids a race where PublicOnly's
  // Navigate fires before LoginPage's handleSubmit resolves the destination.
  return children;
}

function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas-soft">
      <Spinner className="size-6 text-muted-foreground" />
    </div>
  );
}
