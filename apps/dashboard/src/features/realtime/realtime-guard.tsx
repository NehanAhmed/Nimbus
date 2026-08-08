import { useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../auth/auth-context";
import { useActiveWorkspace } from "../workspaces/queries/use-active-workspace";
import { workspaceQueryKeys } from "../workspaces/queries/query-keys";
import type { WorkspaceSummary } from "../workspaces/api/workspaces-api";
import { useRealtime } from "./realtime-context";
import type { WorkspaceEvent } from "./event-types";

/**
 * Reacts to realtime events that change the URL. Lives inside the router
 * (it needs `useNavigate`/`useLocation`) and is rendered by the dashboard
 * shell, so it can watch the route for the currently open issue.
 *
 * Cache reconciliation is intentionally handled elsewhere; this component only
 * navigates:
 * - the signed-in user is removed from a workspace → back to the landing
 *   redirect (which sends them to their remaining workspace);
 * - the active workspace is deleted → back to the landing redirect;
 * - the workspace referenced by the current URL is renamed → preserve the
 *   sub-route under the new slug;
 * - the currently open issue is deleted → back to the board.
 *
 * Latest values are read through refs so the subscription is registered once
 * and never misses an event due to stale closures.
 */
export function RealtimeGuard({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { subscribeToEvents } = useRealtime();
  const activeWorkspace = useActiveWorkspace();

  const pathnameRef = useRef(pathname);
  const userIdRef = useRef(user?.id);
  const activeRef = useRef(activeWorkspace);
  const queryClientRef = useRef(queryClient);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);

  useEffect(() => {
    activeRef.current = activeWorkspace;
  }, [activeWorkspace]);

  useEffect(() => {
    queryClientRef.current = queryClient;
  }, [queryClient]);

  useEffect(() => {
    return subscribeToEvents((event: WorkspaceEvent) => {
      const active = activeRef.current;
      const currentPath = pathnameRef.current;

      switch (event.type) {
        case "member.removed": {
          if (event.data.userId !== userIdRef.current) return;
          // Resolve the workspace name from the list cache — `useActiveWorkspace`
          // falls back to the first workspace on non-workspace routes, which may
          // not be the one this removal came from.
          const name =
            queryClientRef.current
              .getQueryData<WorkspaceSummary[]>(workspaceQueryKeys.list)
              ?.find((workspace) => workspace.id === event.data.workspaceId)?.name ??
            active?.name;
          toast.info(
            `You were removed from "${name ?? "a workspace"}".`,
          );
          navigate("/", { replace: true });
          return;
        }
        case "workspace.deleted": {
          if (!active || event.data.id !== active.id) return;
          toast.info(`The workspace "${event.data.name}" was deleted.`);
          navigate("/", { replace: true });
          return;
        }
        case "workspace.updated": {
          if (!active || event.data.id !== active.id) return;
          if (event.data.slug === active.slug) return;
          // Only rewrite when the current URL actually references the renamed
          // workspace. `useActiveWorkspace` falls back to the first workspace on
          // non-workspace routes, so this check keeps us off a 404 for pages
          // like /profile or /workspaces/new.
          const prefix = `/workspaces/${active.slug}`;
          const referencesRenamedWorkspace =
            currentPath === prefix || currentPath.startsWith(`${prefix}/`);
          if (!referencesRenamedWorkspace) return;
          const rest = currentPath.slice(prefix.length);
          navigate(`/workspaces/${event.data.slug}${rest}`, { replace: true });
          return;
        }
        case "issue.deleted": {
          if (!active) return;
          const match = currentPath.match(
            /^\/workspaces\/[^/]+\/issues\/([^/]+)/,
          );
          if (match && match[1] === event.data.id) {
            toast.info(`The issue "${event.data.title}" was deleted.`);
            navigate(`/workspaces/${active.slug}`, { replace: true });
          }
          return;
        }
        default:
          return;
      }
    });
  }, [subscribeToEvents, navigate]);

  return <>{children}</>;
}
