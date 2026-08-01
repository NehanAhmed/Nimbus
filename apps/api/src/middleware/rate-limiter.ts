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
  message: { error: "Too many attempts. Try again later." },
});

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Try again later." },
});

export const workspaceLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Try again later." },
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
    assignRedisStore(workspaceLimiter, store);
  } catch {
    await redisClient?.disconnect();
    redisClient = null;
  }
}

initRedis();
