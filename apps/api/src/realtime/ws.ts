import type { IncomingMessage, Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { verifyAccessToken } from "../utils/jwt.js";

const HEARTBEAT_INTERVAL_MS = 30_000;

interface AuthenticatedSocket extends WebSocket {
  userId: string;
  isAlive: boolean;
}

const clients = new Map<string, Set<AuthenticatedSocket>>();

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

function authenticate(req: IncomingMessage): string | null {
  const accessToken = parseCookies(req.headers.cookie).accessToken;
  if (!accessToken) return null;
  try {
    return verifyAccessToken(accessToken).userId;
  } catch {
    return null;
  }
}

export function initWebSocketServer(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const userId = authenticate(req);
    if (!userId) {
      socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      (ws as AuthenticatedSocket).userId = userId;
      wss.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    const socket = ws as AuthenticatedSocket;
    socket.isAlive = true;

    const userSockets = clients.get(socket.userId) ?? new Set<AuthenticatedSocket>();
    userSockets.add(socket);
    clients.set(socket.userId, userSockets);

    socket.on("pong", () => {
      socket.isAlive = true;
    });

    socket.on("close", () => {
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
