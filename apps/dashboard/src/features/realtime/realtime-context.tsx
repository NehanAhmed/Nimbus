import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/auth-context";
import { fetchWorkspaces } from "../workspaces/api/workspaces-api";
import { workspaceQueryKeys } from "../workspaces/queries/query-keys";
import { applyWorkspaceEvent } from "./cache-sync";
import {
  realtimeClient,
  type ConnectionStatus,
} from "./ws-client";
import type { WorkspaceEvent } from "./event-types";

interface RealtimeContextValue {
  /** Connection state of the shared socket. */
  status: ConnectionStatus;
  /** Subscribe to the workspace-events stream. Returns an unsubscribe fn. */
  subscribeToEvents: (handler: (event: WorkspaceEvent) => void) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | undefined>(
  undefined,
);

/**
 * Owns the singleton WebSocket client for the lifetime of the app:
 *
 * - connects while authenticated, disconnects on logout;
 * - keeps the server subscription in sync with the user's workspace list
 *   (the client re-applies the desired set on every reconnect, so workspaces
 *   created or joined while offline are picked up automatically);
 * - routes every event into the TanStack Query cache (`cache-sync.ts`);
 * - refetches workspace-scoped queries after a reconnect to recover any
 *   events missed while the socket was down.
 *
 * Navigation on destructive events (removal, deletion, slug change) is owned
 * by `RealtimeGuard`, which lives inside the router — this provider never
 * navigates.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  // Shares the cache key with `useWorkspaces`; gated on auth so logged-out page
  // loads don't fire a pointless 401 (the profile query already handles the
  // session bootstrap).
  const { data: workspaces } = useQuery({
    queryKey: workspaceQueryKeys.list,
    queryFn: fetchWorkspaces,
    enabled: isAuthenticated,
  });

  const status = useSyncExternalStore(
    useCallback(
      (listener) => realtimeClient.onStatusChange(listener),
      [],
    ),
    () => realtimeClient.getStatus(),
  );

  // (Re)connect while authenticated. The client is idempotent, so repeated
  // calls (and StrictMode remounts) are harmless; disconnect on logout.
  useEffect(() => {
    if (!isAuthenticated) {
      realtimeClient.disconnect();
      return;
    }
    realtimeClient.connect();
    return () => realtimeClient.disconnect();
  }, [isAuthenticated]);

  // Cache sync + reconnect-heal refetch.
  const prevStatusRef = useRef<ConnectionStatus>(status);
  useEffect(() => {
    if (isAuthenticated && prevStatusRef.current !== "connected" && status === "connected") {
      // A fresh connection may have missed events while offline; refetch the
      // workspace subtree so mounted queries reconcile.
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.list,
      });
    }
    prevStatusRef.current = status;
  }, [isAuthenticated, status, queryClient]);

  // Keep the server subscription aligned with the workspace list. The client
  // dedupes and only sends when the set changes; after a reconnect it resends
  // the stored set automatically.
  useEffect(() => {
    if (!isAuthenticated) return;
    realtimeClient.subscribe((workspaces ?? []).map((workspace) => workspace.id));
  }, [isAuthenticated, workspaces]);

  // Route events into the query cache.
  useEffect(() => {
    if (!isAuthenticated) return;
    return realtimeClient.onEvent((event) => {
      applyWorkspaceEvent(queryClient, event);
    });
  }, [isAuthenticated, queryClient]);

  const subscribeToEvents = useCallback(
    (handler: (event: WorkspaceEvent) => void) => realtimeClient.onEvent(handler),
    [],
  );

  const value: RealtimeContextValue = { status, subscribeToEvents };

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime(): RealtimeContextValue {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error("useRealtime must be used within a RealtimeProvider");
  }
  return context;
}
