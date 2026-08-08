import { useRealtime } from "./realtime-context";
import type { ConnectionStatus as Status } from "./ws-client";

const STATUS_LABELS: Record<Status, string> = {
  offline: "Offline",
  connecting: "Connecting…",
  reconnecting: "Reconnecting…",
  connected: "Connected",
};

const STATUS_DOT: Record<Status, string> = {
  offline: "bg-destructive",
  connecting: "bg-accent-orange",
  reconnecting: "bg-accent-orange",
  connected: "bg-accent-green",
};

/**
 * Small live indicator for the shared realtime socket, rendered in the sidebar
 * footer. Offline = events are not flowing (and stale-connection detection is
 * the best we get until the API adds ping/pong); a reconnect heal refetches
 * workspace data on the next successful connection.
 */
export function ConnectionStatus() {
  const { status } = useRealtime();

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground"
    >
      <span
        className={`size-2 shrink-0 rounded-full ${STATUS_DOT[status]}`}
        aria-hidden="true"
      />
      <span>{STATUS_LABELS[status]}</span>
    </div>
  );
}
