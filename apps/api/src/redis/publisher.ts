import { Redis } from "ioredis";
import { env } from "../config.js";
import type { WorkspaceEventType } from "@nimbus/types/constants.js";

const redisUrl = env.REDIS_URL;

export interface EventMessage {
  workspaceId: string;
  event: {
    type: WorkspaceEventType;
    data: Record<string, unknown>;
  };
  /** When set, deliver only to this user's sockets instead of broadcasting. */
  targetUserId?: string;
}

const redis = redisUrl
  ? new Redis(redisUrl, {
      // Fail fast instead of buffering events that would be delivered stale
      // after a reconnect.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 2,
      // Back off slowly instead of ioredis's aggressive default (retries
      // every ~100ms). Caps at one attempt per 10s.
      retryStrategy: (times) => Math.min(times * 500, 10_000),
    })
  : null;

let connectionErrorLogged = false;

if (redis) {
  // Without this listener, an 'error' event (e.g. ECONNREFUSED) has no
  // handler and crashes the process. Log once per outage, not per retry.
  redis.on("error", (error) => {
    if (!connectionErrorLogged) {
      console.error(`Redis publisher unavailable: ${error.message}`);
      connectionErrorLogged = true;
    }
  });
  redis.on("ready", () => {
    connectionErrorLogged = false;
    console.log("Redis publisher connected");
  });
}

export const publishMessage = async (
  channel: string,
  message: EventMessage
): Promise<void> => {
  if (!redis) return;
  try {
    await redis.publish(channel, JSON.stringify(message));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`Failed to publish to ${channel}: ${detail}`);
  }
};

export const closePublisher = async (): Promise<void> => {
  if (!redis) return;
  await redis.quit();
};
