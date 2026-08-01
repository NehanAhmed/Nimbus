import rateLimit, { type Store } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { createClient } from "redis";
import { env } from "../config.js";

let redisClient: ReturnType<typeof createClient> | null = null;

function assignRedisStore(limiter: ReturnType<typeof rateLimit>, store: Store) {
  (limiter as unknown as { store: Store }).store = store;
}

export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
    error: "Too many attempts. Try again later.",
  },
});

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Try again later.",
    error: "Too many requests. Try again later.",
  },
});

export const workspaceReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Try again later.",
    error: "Too many requests. Try again later.",
  },
});

export const workspaceWriteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Try again later.",
    error: "Too many requests. Try again later.",
  },
});

async function initRedis(): Promise<void> {
  if (!env.REDIS_URL) return;
  try {
    redisClient = createClient({ url: env.REDIS_URL });
    await redisClient.connect();
    const store = new RedisStore({
      sendCommand: (...args: [string, ...string[]]) =>
        redisClient!.sendCommand(args),
    });
    assignRedisStore(authLimiter, store);
    assignRedisStore(generalLimiter, store);
    assignRedisStore(workspaceReadLimiter, store);
    assignRedisStore(workspaceWriteLimiter, store);
  } catch {
    await redisClient?.disconnect();
    redisClient = null;
  }
}

initRedis();
