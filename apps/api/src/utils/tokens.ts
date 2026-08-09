import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { AuthTokenType } from "@nimbus/types/constants.js";
import { VERIFICATION_TOKEN_BYTES } from "@nimbus/types/constants.js";
import { db } from "../db/index.js";
import { authTokens } from "../db/schema.js";

/**
 * Generates an opaque, high-entropy one-time token. 256 bits of randomness is
 * effectively unguessable; the token is shown to the user exactly once (in the
 * email link) and only its SHA-256 hash is ever stored.
 */
export function generateToken(): string {
  return crypto.randomBytes(VERIFICATION_TOKEN_BYTES).toString("base64url");
}

/** One-way hash used at rest — mirrors `hashRefreshToken` in `utils/jwt.ts`. */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Creates a one-time auth token for a user, first revoking any outstanding
 * tokens of the same type. Reissue is deliberately destructive: a user who
 * requests a fresh link must not be left with multiple live tokens.
 *
 * Two sequential writes with no transaction (the Neon HTTP driver has none);
 * ordering is safe because reissuing intentionally invalidates the old token.
 *
 * Returns the plaintext token so the caller can build the email link. Only the
 * hash is persisted.
 */
export async function createAuthToken(
  userId: string,
  type: AuthTokenType,
  ttlMs: number,
): Promise<string> {
  await db
    .delete(authTokens)
    .where(and(eq(authTokens.userId, userId), eq(authTokens.type, type)));

  const token = generateToken();
  await db.insert(authTokens).values({
    userId,
    type,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + ttlMs),
  });

  return token;
}

/**
 * Looks up a one-time token by its hash. Returns `null` when the token is
 * unknown, already consumed, or expired — callers MUST surface the same
 * uniform error for all three cases so they stay indistinguishable.
 */
export async function consumeAuthToken(
  type: AuthTokenType,
  token: string,
): Promise<{ id: string; userId: string } | null> {
  const [row] = await db
    .select({
      id: authTokens.id,
      userId: authTokens.userId,
      expiresAt: authTokens.expiresAt,
    })
    .from(authTokens)
    .where(
      and(
        eq(authTokens.type, type),
        eq(authTokens.tokenHash, hashToken(token)),
      ),
    );

  if (!row) return null;
  if (row.expiresAt.getTime() <= Date.now()) return null;
  return { id: row.id, userId: row.userId };
}
