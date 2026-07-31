import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { createClient } from "redis";
import { env } from "../config.js";

let redisClient: ReturnType<typeof createClient> | null = null;
let redisAvailable = false;

async function initRedis() {
  if (!env.REDIS_URL) return;
  try {
    redisClient = createClient({ url: env.REDIS_URL });
    await redisClient.connect();
    redisAvailable = true;
  } catch {
    redisAvailable = false;
  }
}

function getStore() {
  if (redisAvailable && redisClient) {
    return new RedisStore({
      sendCommand: (...args: [string, ...string[]]) =>
        redisClient!.sendCommand(args),
    });
  }
  return undefined;
}

initRedis();

export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: getStore(),
  message: { error: "Too many attempts. Try again later." },
});

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  store: getStore(),
  message: { error: "Too many requests. Try again later." },
});

export const workspaceLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: getStore(),
  message: { error: "Too many requests. Try again later." },
});