import bcrypt from "bcrypt";
import { BCRYPT_SALT_ROUNDS } from "@nimbus/types/constants.js";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

export async function comparePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Placeholder bcrypt hash for accounts provisioned by an email workspace
 * invite (see `generateWorkspaceInvite`): such users have no password until
 * they complete the accept-invite flow. `users.password_hash` is NOT NULL, so
 * this sentinel satisfies the column; `acceptInvite` refuses to run when the
 * account's hash differs, which stops a malicious admin from emailing an
 * invite to someone's existing account and having the accept flow overwrite
 * their password. Same cost (BCRYPT_SALT_ROUNDS = 12) as real hashes.
 */
export const INVITE_PENDING_PASSWORD_HASH =
  "$2b$12$7FDPJwQ2VqblOdaA5lyzkeUc88t/hyVQtIhv.AOelwDKuLgmxT3Oe";
