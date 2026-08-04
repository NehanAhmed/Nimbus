import type { IncomingMessage, Server } from "node:http";
import { and, eq, inArray } from "drizzle-orm";
import { WebSocket, WebSocketServer } from "ws";
import { db } from "../db/index.js";
import { workspaceMembers } from "../db/schema.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { env } from "../config.js";

const HEARTBEAT_INTERVAL_MS = 30_000;
const MAX_CONNECTIONS_PER_USER = 5;
const MAX_WORKSPACES_PER_MESSAGE = 50;
const MAX_MESSAGES_PER_WINDOW = 60;
const MESSAGE_WINDOW_MS = 60_000;
const MAX_PAYLOAD_BYTES = 16 * 1024;

const allowedOrigins = new Set(
  env.WEB_APP_ORIGIN.split(",").map((origin) => origin.trim()),
);

interface AuthenticatedSocket extends WebSocket {
  userId: string;
  accessTokenExpiresAt: number;
  isAlive: boolean;
  messageWindowStart: number;
  messageCount: number;
}

interface SubscribeMessage {
  type: "subscribe";
  workspaceIds: string[];
}

const clients = new Map<string, Set<AuthenticatedSocket>>();
const workspaceSubscriptions = new Map<string, Set<AuthenticatedSocket>>();
const socketWorkspaces = new WeakMap<AuthenticatedSocket, Set<string>>();

function isSubscribeMessage(value: unknown): value is SubscribeMessage {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.type === "subscribe" &&
    Array.isArray(candidate.workspaceIds) &&
    candidate.workspaceIds.every((id) => typeof id === "string")
  );
}

async function subscribeToWorkspaces(
  socket: AuthenticatedSocket,
  workspaceIds: string[],
): Promise<void> {
  const uniqueIds = [...new Set(workspaceIds)].slice(
    0,
    MAX_WORKSPACES_PER_MESSAGE,
  );
  if (uniqueIds.length === 0) return;

  try {
    const rows = await db
      .select({ workspaceId: workspaceMembers.workspaceId })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.userId, socket.userId),
          inArray(workspaceMembers.workspaceId, uniqueIds),
        ),
      );
    const memberWorkspaceIds = new Set(rows.map((row) => row.workspaceId));
    const subscribed = socketWorkspaces.get(socket) ?? new Set<string>();

    for (const workspaceId of uniqueIds) {
      if (!memberWorkspaceIds.has(workspaceId)) continue;
      if (subscribed.has(workspaceId)) continue;

      subscribed.add(workspaceId);
      const sockets =
        workspaceSubscriptions.get(workspaceId) ??
        new Set<AuthenticatedSocket>();
      sockets.add(socket);
      workspaceSubscriptions.set(workspaceId, sockets);
    }

    socketWorkspaces.set(socket, subscribed);
  } catch (error) {
    console.error("Failed to subscribe socket to workspaces:", error);
  }
}

function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (!rawName) continue;
    cookies[rawName] = rest.join("=");
  }
  return cookies;
}

function authenticate(
  req: IncomingMessage,
): { userId: string; expiresAt: number } | null {
  const accessToken = parseCookies(req.headers.cookie).accessToken;
  if (!accessToken) return null;
  try {
    const payload = verifyAccessToken(accessToken);
    if (!payload.exp || payload.exp * 1000 <= Date.now()) return null;
    return { userId: payload.userId, expiresAt: payload.exp * 1000 };
  } catch {
    return null;
  }
}

export function initWebSocketServer(server: Server): WebSocketServer {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_PAYLOAD_BYTES,
  });

  server.on("upgrade", (req, socket, head) => {
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.has(origin)) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }

    const auth = authenticate(req);
    if (!auth) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }
    const userId = auth.userId;

    const userSockets = clients.get(userId);
    if (userSockets && userSockets.size >= MAX_CONNECTIONS_PER_USER) {
      socket.write("HTTP/1.1 429 Too Many Requests\r\n\r\n");
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      const authenticated = ws as AuthenticatedSocket;
      authenticated.userId = userId;
      authenticated.accessTokenExpiresAt = auth.expiresAt;
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    const socket = ws as AuthenticatedSocket;
    socket.isAlive = true;
    socket.messageWindowStart = Date.now();
    socket.messageCount = 0;

    const userSockets =
      clients.get(socket.userId) ?? new Set<AuthenticatedSocket>();
    userSockets.add(socket);
    clients.set(socket.userId, userSockets);

    socket.on("pong", () => {
      socket.isAlive = true;
    });

    socket.on("error", (error) => {
      console.error("WebSocket error:", error);
    });

    socket.on("message", (raw) => {
      // Re-validate the access token's expiry on every message so a socket
      // opened just before expiry cannot outlive the access session.
      if (Date.now() >= socket.accessTokenExpiresAt) {
        socket.close(1008, "Session expired");
        return;
      }

      const now = Date.now();
      if (now - socket.messageWindowStart >= MESSAGE_WINDOW_MS) {
        socket.messageWindowStart = now;
        socket.messageCount = 0;
      }
      socket.messageCount += 1;
      if (socket.messageCount > MAX_MESSAGES_PER_WINDOW) {
        socket.close(1008, "Rate limit exceeded");
        return;
      }

      try {
        const parsed = JSON.parse(raw.toString()) as unknown;
        if (isSubscribeMessage(parsed)) {
          void subscribeToWorkspaces(socket, parsed.workspaceIds);
        }
      } catch {
        // Ignore malformed messages
      }
    });

    socket.on("close", () => {
      const subscribedWorkspaces = socketWorkspaces.get(socket);
      if (subscribedWorkspaces) {
        for (const workspaceId of subscribedWorkspaces) {
          const sockets = workspaceSubscriptions.get(workspaceId);
          if (!sockets) continue;
          sockets.delete(socket);
          if (sockets.size === 0) {
            workspaceSubscriptions.delete(workspaceId);
          }
        }
        socketWorkspaces.delete(socket);
      }

      userSockets.delete(socket);
      if (userSockets.size === 0) {
        clients.delete(socket.userId);
      }
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      const socket = ws as AuthenticatedSocket;
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }, HEARTBEAT_INTERVAL_MS);

  wss.on("close", () => {
    clearInterval(heartbeat);
  });

  return wss;
}

export function sendToUser(userId: string, payload: unknown): void {
  const message = JSON.stringify(payload);
  const userSockets = clients.get(userId);
  if (!userSockets) return;
  for (const socket of userSockets) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(message);
    }
  }
}

export function broadcastToWorkspace(
  workspaceId: string,
  payload: unknown,
): void {
  const message = JSON.stringify(payload);
  const sockets = workspaceSubscriptions.get(workspaceId);
  if (!sockets) return;
  for (const socket of sockets) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(message);
    }
  }
}

export function removeUserWorkspaceSubscriptions(
  userId: string,
  workspaceId: string,
): void {
  const userSockets = clients.get(userId);
  if (!userSockets) return;

  for (const socket of userSockets) {
    const subscribed = socketWorkspaces.get(socket);
    if (!subscribed?.has(workspaceId)) continue;

    subscribed.delete(workspaceId);
    const sockets = workspaceSubscriptions.get(workspaceId);
    if (!sockets) continue;
    sockets.delete(socket);
    if (sockets.size === 0) {
      workspaceSubscriptions.delete(workspaceId);
    }
  }
}

export function clearWorkspaceSubscriptions(workspaceId: string): void {
  const sockets = workspaceSubscriptions.get(workspaceId);
  if (!sockets) return;

  for (const socket of sockets) {
    socketWorkspaces.get(socket)?.delete(workspaceId);
  }
  workspaceSubscriptions.delete(workspaceId);
}
