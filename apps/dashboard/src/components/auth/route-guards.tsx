import { useEffect, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "../../features/auth/auth-context";
import {
  rememberAuthRedirect,
  resolveAuthenticatedDestination,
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

  useEffect(() => {
    if (status === "unauthenticated") {
      // Persist the full requested URL so the user is returned to their
      // original deep link (e.g. `/join?inviteId=…&token=…`) after signing in
      // or registering — even across the register → verify-email hops, where
      // router `state` would be dropped.
      rememberAuthRedirect(restoreLocation(location));
    }
  }, [status, location]);

  if (status === "loading") {
    return <FullScreenLoader />;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  return children;
}

/**
 * Wraps auth-only pages. Signed-in visitors are bounced back to where they
 * came from (or the dashboard).
 */
export function PublicOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <FullScreenLoader />;
  }

  if (status === "authenticated") {
    // Restore the full requested URL (path + search + hash) so invite links
    // (`/join?inviteId=…&token=…`) survive a sign-in round-trip.
    return <Navigate to={resolveAuthenticatedDestination(location)} replace />;
  }

  return children;
}

function FullScreenLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas-soft">
      <Spinner className="size-6 text-muted-foreground" />
    </div>
  );
}
