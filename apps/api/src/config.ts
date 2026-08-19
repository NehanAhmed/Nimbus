import { config } from "dotenv";

config({ path: ".env" });
config({ path: ".env.local" });

const REQUIRED_ENV_VARS = [
  "DATABASE_URL",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
] as const;

const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missing.join(", ")}. Check apps/api/.env and apps/api/.env.local.`,
  );
}

if (process.env.NODE_ENV === "production") {
  // Fail fast on configurations that silently weaken security in production:
  // a default CORS origin, an undecided proxy setup, or no shared rate-limit
  // store.
  const productionMissing: string[] = [];
  if (process.env.WEB_APP_ORIGIN === undefined) {
    productionMissing.push("WEB_APP_ORIGIN");
  }
  if (process.env.TRUST_PROXY === undefined) {
    productionMissing.push(
      'TRUST_PROXY (set "true" only if a proxy overwrites X-Forwarded-For)',
    );
  }
  if (!process.env.REDIS_URL) {
    productionMissing.push("REDIS_URL");
  }
  if (!process.env.RESEND_API_KEY) {
    productionMissing.push("RESEND_API_KEY");
  }
  if (!process.env.EMAIL_FROM) {
    productionMissing.push("EMAIL_FROM");
  }
  if (productionMissing.length > 0) {
    throw new Error(
      `Production configuration incomplete: ${productionMissing.join(", ")}.`,
    );
  }

  if (
    (process.env.JWT_ACCESS_SECRET?.length ?? 0) < 32 ||
    (process.env.JWT_REFRESH_SECRET?.length ?? 0) < 32
  ) {
    throw new Error(
      "JWT secrets must be at least 32 characters long in production.",
    );
  }
}

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? "",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? "",
  REDIS_URL: process.env.REDIS_URL ?? "",
  WEB_APP_ORIGIN: process.env.WEB_APP_ORIGIN ?? "http://localhost:3000",
  TRUST_PROXY: process.env.TRUST_PROXY === "true",
  RESEND_API_KEY: process.env.RESEND_API_KEY ?? "",
  EMAIL_FROM: process.env.EMAIL_FROM ?? "",
  // ImageKit — optional, but all three must be set together (the imagekit
  // service validates this and avatar endpoints degrade to 503 otherwise).
  IMAGEKIT_PUBLIC_KEY: process.env.IMAGEKIT_PUBLIC_KEY ?? "",
  IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY ?? "",
  IMAGEKIT_URL_ENDPOINT: process.env.IMAGEKIT_URL_ENDPOINT ?? "",
} as const;
