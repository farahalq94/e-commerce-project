import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/** Paying with Tap. The tap-checkout Edge Function does the work; see supabase/functions. */

export type PaymentStatus = "pending" | "paid" | "failed";
export type CheckoutResult = { ok: true; paymentId: string; url: string } | { ok: false; reason: string };

/** Starts paying for the cart. Send the member to the returned page, which is Tap's own. */
export async function startCheckout(
  db: SupabaseClient<Database>,
  order: { name: string; email: string; total: number; from: "web" | "app" },
): Promise<CheckoutResult> {
  const { data, error } = await db.functions.invoke<{ payment_id: string; url: string }>("tap-checkout", {
    body: { name: order.name, email: order.email, expected_total: order.total, from: order.from },
  });
  if (!error && data?.url.startsWith("https://")) return { ok: true, paymentId: data.payment_id, url: data.url };

  let reason = "Sorry, we couldn't start your payment just now. Please try again in a moment.";
  try {
    const body = await (error as { context?: Response } | null)?.context?.json();
    if (typeof body?.error === "string") reason = body.error;
  } catch {
    // no readable reason: keep the general message
  }
  return { ok: false, reason };
}

/** Finds our payment id in the address Tap returns to. */
export const paymentIdIn = (search: string) =>
  search.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i)?.[0] ?? null;

const EVERY_MS = 3000;
const GIVE_UP_MS = 17 * 60_000; // Tap's page closes after 15 minutes

/**
 * Follows a payment until it is paid or failed, or `null` if we never found out. Reads our own record,
 * which Tap's webhook updates, and asks Tap directly now and then. Returns a function that stops it.
 */
export function watchPayment(
  db: SupabaseClient<Database>,
  id: string,
  onResult: (status: "paid" | "failed" | null) => void,
): () => void {
  const startedAt = Date.now();
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function look(turn: number) {
    let status: string | undefined;
    try {
      if (turn % 5 === 0) {
        const { data } = await db.functions.invoke<{ status: string }>("tap-checkout", { body: { payment_id: id } });
        status = data?.status;
      } else {
        const { data } = await db.from("payments").select("status").eq("id", id).maybeSingle();
        status = data?.status;
      }
    } catch {
      // offline for a moment: keep trying
    }
    if (stopped) return;
    if (status === "paid" || status === "failed") return onResult(status);
    if (Date.now() - startedAt > GIVE_UP_MS) return onResult(null);
    timer = setTimeout(() => void look(turn + 1), EVERY_MS);
  }
  void look(0);

  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
