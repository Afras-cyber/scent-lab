import "server-only";

import { hash, verify } from "@node-rs/argon2";

// Argon2id with the library defaults (19 MiB, 2 passes: the OWASP minimum).

export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export async function verifyPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/**
 * `admin_users` columns for a new password. The time comes from the server,
 * so it shares a clock with the session sign-in time: `requireAdmin` refuses
 * older sessions, which signs the account out everywhere. It also ends a
 * lockout.
 */
export async function newPasswordColumns(password: string) {
  return {
    password_hash: await hashPassword(password),
    password_changed_at: new Date().toISOString(),
    failed_login_count: 0,
    locked_until: null,
  };
}

let dummyHash: Promise<string> | undefined;

/** Spends the same time as a real check, so unknown emails can't be told apart by timing. */
export async function burnPasswordCheck(password: string): Promise<void> {
  dummyHash ??= hash("not-a-real-password");
  await verifyPassword(await dummyHash, password);
}
