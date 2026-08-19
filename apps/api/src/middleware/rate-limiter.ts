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

export const emailLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
    error: "Too many attempts. Try again later.",
  },
});

// Avatar uploads hit an external image service, so they get their own tighter
// limiter (uploads AND removals share it).
export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many uploads. Try again later.",
    error: "Too many uploads. Try again later.",
  },
});

async function initRedis(): Promise<void> {
  if (!env.REDIS_URL) {
    // In-memory stores reset on restart and split per instance. That is only
    // acceptable in development — refuse to boot in production without a
    // shared store.
    if (env.NODE_ENV === "production") {
      throw new Error(
        "REDIS_URL is required in production: rate limits must use a shared store.",
      );
    }
    return;
  }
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
    assignRedisStore(emailLimiter, store);
    assignRedisStore(uploadLimiter, store);
  } catch (error) {
    if (env.NODE_ENV === "production") {
      throw error;
    }
    console.error("Redis unavailable, falling back to in-memory rate limiting");
    await redisClient?.disconnect();
    redisClient = null;
  }
}

initRedis();
