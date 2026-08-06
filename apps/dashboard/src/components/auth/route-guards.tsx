import type { ReactNode } from "react";
import { Navigate, useLocation, type Location } from "react-router";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "../../features/auth/auth-context";

/**
 * Wraps protected pages. While the session is bootstrapping a loader is shown;
 * once signed out the user is redirected to the login page (remembering where
 * they were headed so login can restore it).
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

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
    const from = (location.state as { from?: Location } | null)?.from;
    return <Navigate to={from?.pathname ?? "/"} replace />;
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
