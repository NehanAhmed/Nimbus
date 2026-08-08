import { tryRefreshSession } from "../../lib/api";
import { SESSION_EXPIRED_EVENT } from "../../lib/api";
import { isWorkspaceEvent, type WorkspaceEvent } from "./event-types";
import { resolveWsUrl } from "./ws-url";

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "offline";

/** First reconnect wait; doubles each attempt up to `MAX_RECONNECT_DELAY_MS`. */
const MIN_RECONNECT_DELAY_MS = 1_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

/** Jitter added to every backoff so parallel tabs don't reconnect in lockstep. */
const RECONNECT_JITTER_MS = 250;

/**
 * App-level liveness probe cadence. The server answers `{type:"ping"}` with
 * `{type:"pong",t}` (a separate control-frame rate budget), so the client can
 * tell a socket that stopped receiving frames (laptop sleep, network
 * blackhole) apart from a healthy one. ~2× the server's 30s protocol heartbeat.
 */
const PING_INTERVAL_MS = 20_000;
/** No frame (event or pong) for this long → the connection is dead. */
const STALE_TIMEOUT_MS = 45_000;

/**
 * The server closes with `1008 "Session expired"` when the socket's access
 * token lapses mid-connection (1008 is also used server-side for rate-limit
 * aborts, but the client sends at most a couple of control messages per
 * connection, so in practice a 1008 here means the token expired). The client
 * responds by silently refreshing the session and reconnecting; if the refresh
 * fails, the session is gone.
 */
const CLOSE_SESSION_EXPIRED = 1008;
/** A deliberate client-initiated close (logout, provider teardown). */
const CLOSE_NORMAL = 1000;
/** Client-initiated close after a staleness timeout — just reconnect. */
const CLOSE_STALE = 4001;

type EventHandler = (event: WorkspaceEvent) => void;
type StatusHandler = (status: ConnectionStatus) => void;

/**
 * Singleton WebSocket client for the workspace-events stream.
 *
 * Responsibilities:
 * - connect/disconnect that is idempotent and safe under React 19 StrictMode;
 * - automatic reconnect with exponential backoff + jitter;
 * - stale-connection detection: an app-level ping/pong loop, a staleness
 *   timeout that force-closes dead sockets, and `visibilitychange` +
 *   `online`/`offline` handling so a sleeping tab recovers instantly;
 * - a subscription queue that is (re)applied on every connect, so workspaces
 *   created or joined while offline are picked up once the socket returns;
 * - session-expiry recovery (`1008`) via the single-flight refresh helper;
 * - typed event delivery; malformed frames are dropped silently.
 *
 * The React layer subscribes to `onEvent`/`onStatusChange` (or uses the client
 * as an external store via `getStatus` + `onStatusChange`). The transport never
 * touches React Query — cache reconciliation lives in `cache-sync.ts`.
 */
class RealtimeClient {
  private socket: WebSocket | null = null;
  private status: ConnectionStatus = "offline";
  private shouldConnect = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private desiredWorkspaceIds = new Set<string>();
  private lastMessageAt = 0;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private browserListenersAttached = false;

  private eventHandlers = new Set<EventHandler>();
  private statusHandlers = new Set<StatusHandler>();

  connect(): void {
    this.shouldConnect = true;
    // A fresh (re)connect after logout/login should present as "connecting",
    // not a continuation of a previous reconnect loop.
    this.reconnectAttempt = 0;
    this.attachBrowserListeners();
    this.ensureSocket();
  }

  disconnect(): void {
    this.shouldConnect = false;
    this.clearReconnectTimer();
    this.clearPingTimer();

    const socket = this.socket;
    if (socket) {
      this.socket = null;
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close(CLOSE_NORMAL);
      }
    }
    this.lastMessageAt = 0;
    this.setStatus("offline");
  }

  /**
   * Sets the desired workspace subscription set. Dedupes by id, sends the
   * control message immediately when the socket is open, and otherwise stores
   * the set for the next (re)connect. Safe to call with the same list on every
   * render — the client only sends when the set actually changes.
   */
  subscribe(workspaceIds: string[]): void {
    const next = new Set(workspaceIds);
    if (
      next.size === this.desiredWorkspaceIds.size &&
      [...next].every((id) => this.desiredWorkspaceIds.has(id))
    ) {
      return;
    }
    this.desiredWorkspaceIds = next;
    this.sendSubscribe();
  }

  /** Subscribes to typed events. Returns an unsubscribe function. */
  onEvent(handler: EventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  /** Subscribes to status transitions. Returns an unsubscribe function. */
  onStatusChange(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    return () => this.statusHandlers.delete(handler);
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  private ensureSocket(): void {
    if (this.reconnectTimer) {
      this.clearReconnectTimer();
    }

    const socket = this.socket;
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.openSocket();
  }

  private openSocket(): void {
    if (!this.shouldConnect) return;

    this.setStatus(this.reconnectAttempt === 0 ? "connecting" : "reconnecting");

    let socket: WebSocket;
    try {
      socket = new WebSocket(resolveWsUrl());
    } catch (error) {
      console.error("Failed to open WebSocket:", error);
      this.scheduleReconnect();
      return;
    }

    socket.onopen = () => {
      if (this.socket !== socket) return;
      this.reconnectAttempt = 0;
      this.lastMessageAt = Date.now();
      this.startPingTimer();
      this.setStatus("connected");
      this.sendSubscribe();
    };

    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      // Any frame proves liveness — events and pongs alike.
      this.lastMessageAt = Date.now();
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(event.data));
      } catch {
        return; // ignore malformed frames
      }
      if (!isWorkspaceEvent(parsed)) return;
      for (const handler of this.eventHandlers) {
        handler(parsed);
      }
    };

    socket.onerror = () => {
      // The close handler owns reconnect scheduling; nothing to do here.
    };

    socket.onclose = (event) => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.clearReconnectTimer();
      this.clearPingTimer();

      if (!this.shouldConnect) {
        this.setStatus("offline");
        return;
      }

      if (event.code === CLOSE_SESSION_EXPIRED) {
        void this.handleSessionExpired();
        return;
      }

      // CLOSE_STALE (4001, client-initiated staleness) and every other close
      // land here. A stale close is NOT a session-expiry — never refresh.
      this.scheduleReconnect();
    };

    this.socket = socket;
  }

  /**
   * The server closed the socket because the access token expired. Refresh the
   * session and reconnect with a fresh token; if the refresh fails, the session
   * is genuinely gone — dispatch the same event the HTTP layer uses so the auth
   * context resets to signed-out.
   */
  private async handleSessionExpired(): Promise<void> {
    const refreshed = await tryRefreshSession();
    if (!this.shouldConnect) return;
    if (refreshed) {
      this.reconnectAttempt = 0;
      // A newer socket may have been opened while the refresh was in flight
      // (e.g. logout → login); don't leak a second connection.
      if (this.socket) return;
      this.openSocket();
    } else {
      this.setStatus("offline");
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  }

  private scheduleReconnect(): void {
    if (!this.shouldConnect || this.reconnectTimer) return;

    // The browser is offline — hold off; the `online` event will reconnect.
    if (!navigator.onLine) {
      this.setStatus("offline");
      return;
    }

    const delay = Math.min(
      MIN_RECONNECT_DELAY_MS * 2 ** this.reconnectAttempt,
      MAX_RECONNECT_DELAY_MS,
    );
    this.reconnectAttempt += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.ensureSocket();
    }, delay + Math.random() * RECONNECT_JITTER_MS);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /** Closes the current socket (if any), letting the close handler reconnect. */
  private forceClose(code: number, reason: string): void {
    const socket = this.socket;
    if (!socket) return;
    this.clearPingTimer();
    if (
      socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING
    ) {
      socket.close(code, reason);
    }
  }

  private isStale(): boolean {
    return (
      this.lastMessageAt > 0 && Date.now() - this.lastMessageAt > STALE_TIMEOUT_MS
    );
  }

  private tickPing(): void {
    const socket = this.socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      this.clearPingTimer();
      return;
    }
    if (this.isStale()) {
      // The connection is blackholed — no frames for too long. Close it so the
      // close handler reconnects (with a fast backoff).
      this.reconnectAttempt = 0;
      this.forceClose(CLOSE_STALE, "Stale connection");
      return;
    }
    socket.send(JSON.stringify({ type: "ping", t: Date.now() }));
  }

  private startPingTimer(): void {
    this.clearPingTimer();
    this.pingTimer = setInterval(() => this.tickPing(), PING_INTERVAL_MS);
  }

  private clearPingTimer(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private sendSubscribe(): void {
    const socket = this.socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    if (this.desiredWorkspaceIds.size === 0) return;

    const message = JSON.stringify({
      type: "subscribe",
      workspaceIds: [...this.desiredWorkspaceIds],
    });
    socket.send(message);
  }

  private setStatus(status: ConnectionStatus): void {
    if (this.status === status) return;
    this.status = status;
    for (const handler of this.statusHandlers) {
      handler(status);
    }
  }

  // --- Browser lifecycle ----------------------------------------------------

  private attachBrowserListeners(): void {
    if (this.browserListenersAttached) return;
    this.browserListenersAttached = true;

    document.addEventListener("visibilitychange", () => {
      this.handleVisibilityChange();
    });
    window.addEventListener("offline", () => {
      this.handleBrowserOffline();
    });
    window.addEventListener("online", () => {
      this.handleBrowserOnline();
    });
  }

  /**
   * Sleeping tabs resume with a dead socket. On becoming visible, don't wait
   * for the next ping tick — if the connection already lapsed, force a close
   * so the close handler reconnects immediately.
   */
  private handleVisibilityChange(): void {
    if (document.visibilityState !== "visible") return;
    if (!this.shouldConnect) return;
    if (this.isStale()) {
      this.reconnectAttempt = 0;
      this.forceClose(CLOSE_STALE, "Stale connection");
    }
  }

  private handleBrowserOffline(): void {
    if (!this.shouldConnect) return;
    this.setStatus("offline");
    // Close the socket; the close handler's scheduleReconnect is a no-op while
    // `navigator.onLine` is false, so no timer is left dangling.
    this.forceClose(CLOSE_NORMAL, "Browser offline");
  }

  private handleBrowserOnline(): void {
    if (!this.shouldConnect) return;
    this.reconnectAttempt = 0;
    this.ensureSocket();
  }
}

/** Module-level singleton shared by the provider and UI components. */
export const realtimeClient = new RealtimeClient();
