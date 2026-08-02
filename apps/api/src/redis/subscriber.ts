import { Redis } from "ioredis";
import { env } from "../config.js";

const redisUrl = env.REDIS_URL;

const redis = redisUrl
  ? new Redis(redisUrl, {
      // Default maxRetriesPerRequest (20) keeps the queued SUBSCRIBE alive
      // across reconnect attempts, so the subscription is established the
      // moment Redis comes back up. No fail-fast here.
      retryStrategy: (times) => Math.min(times * 500, 10_000),
    })
  : null;

let connectionErrorLogged = false;

if (redis) {
  // Without this listener, an 'error' event (e.g. ECONNREFUSED) has no
  // handler and crashes the process. Log once per outage, not per retry.
  redis.on("error", (error) => {
    if (!connectionErrorLogged) {
      console.error(`Redis subscriber unavailable: ${error.message}`);
      connectionErrorLogged = true;
    }
  });
  redis.on("ready", () => {
    connectionErrorLogged = false;
    console.log("Redis subscriber connected");
  });
}

const handlers = new Map<string, (message: string) => void>();

if (redis) {
  // Attach the Redis 'message' listener exactly once. Per-channel callbacks
  // are dispatched through the map, so repeated subscribeToChannel calls for
  // the same channel cannot double-invoke callbacks.
  redis.on("message", (channel, message) => {
    handlers.get(channel)?.(message);
  });
}

export const subscribeToChannel = (
  channel: string,
  callback: (message: string) => void,
): void => {
  if (!redis) return;
  handlers.set(channel, callback);
  void redis.subscribe(channel).catch((error) => {
    console.error(`Failed to subscribe to ${channel}:`, error);
  });
};

export const closeSubscriber = async (): Promise<void> => {
  if (!redis) return;
  await redis.quit();
};
    