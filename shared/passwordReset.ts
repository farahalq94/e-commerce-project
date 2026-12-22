import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Forgotten passwords. Either app asks for an email; its link always opens the
 * website's reset page, where the new password is chosen.
 *
 * Both steps need a client using the "implicit" flow. The other flow ("pkce")
 * only accepts a link in the same browser that asked for it, which would break
 * asking on a phone and opening the email on a computer.
 */

export const RESET_PATH = "/reset-password";
export const MIN_PASSWORD = 6;

const GENERAL = "Sorry, something went wrong. Please try again in a moment.";
const EXPIRED = "This link has expired or was already used. Please ask for a new one.";

/** Sends the email. Returns a message if it failed, or null. Never reveals whether an account exists. */
export async function requestPasswordReset(
  db: SupabaseClient<Database>,
  email: string,
  /** Supabase's site URL when left out */
  redirectTo?: string,
): Promise<string | null> {
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo });
  if (!error) return null;
  if (error.status === 429) return "Too many emails were sent just now. Please wait a while, then try again.";
  if (error.code === "email_address_invalid" || error.code === "validation_failed") {
    return "Please enter a valid email address.";
  }
  return GENERAL;
}

export interface RecoveryTokens {
  access_token: string;
  refresh_token: string;
}

/** Reads the part of a reset link after the "#", or null if it isn't a working reset link. */
export function recoveryTokens(hash: string): RecoveryTokens | null {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const access_token = p.get("access_token");
  const refresh_token = p.get("refresh_token");
  if (p.get("type") !== "recovery" || !access_token || !refresh_token) return null;
  return { access_token, refresh_token };
}

/** Saves the new password and signs the account out everywhere. Returns a message if it failed, or null. */
export async function saveNewPassword(
  db: SupabaseClient<Database>,
  tokens: RecoveryTokens,
  password: string,
): Promise<string | null> {
  const session = await db.auth.setSession(tokens);
  if (session.error) return session.error.status ? EXPIRED : GENERAL;
  const { error } = await db.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return "That's already your password. Choose a different one, or just sign in.";
    if (error.code === "weak_password") return error.message;
    return GENERAL;
  }
  await db.auth.signOut({ scope: "global" });
  return null;
}
