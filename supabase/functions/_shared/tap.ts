// Talking to Tap Payments: https://developers.tap.company
// The secret key stays in the TAP_SECRET_KEY secret. sk_test_… keys never take real money.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

const API = "https://api.tap.company/v2/charges";
const THREE_DECIMALS = ["KWD", "BHD", "OMR", "JOD"];

export interface TapCharge {
  id: string;
  status: string;
  amount: number;
  currency: string;
  live_mode?: boolean;
  reference?: { gateway?: string; payment?: string; order?: string };
  transaction?: { url?: string; created?: string };
}

async function call(path: string, init: RequestInit = {}): Promise<TapCharge> {
  const res = await fetch(API + path, {
    ...init,
    signal: AbortSignal.timeout(20_000),
    headers: {
      Authorization: `Bearer ${Deno.env.get("TAP_SECRET_KEY")}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`Tap answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return await res.json();
}

export const createCharge = (body: unknown) => call("", { method: "POST", body: JSON.stringify(body) });
export const getCharge = (id: string) => call(`/${encodeURIComponent(id)}`);

/** Was this message signed with our secret key? See https://developers.tap.company/docs/webhook */
export async function isFromTap(charge: TapCharge, signature: string | null, secret: string) {
  if (!signature) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const amount = Number(charge.amount);
  // Tap says to round to the currency's decimals but not whether to keep trailing zeros, so allow both.
  const amounts = new Set([amount.toFixed(THREE_DECIMALS.includes(charge.currency) ? 3 : 2), String(amount)]);
  let match = false;
  for (const a of amounts) {
    const text =
      `x_id${charge.id}x_amount${a}x_currency${charge.currency}` +
      `x_gateway_reference${charge.reference?.gateway ?? ""}x_payment_reference${charge.reference?.payment ?? ""}` +
      `x_status${charge.status}x_created${charge.transaction?.created ?? ""}`;
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
    const hex = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
    if (sameText(hex, signature.trim().toLowerCase())) match = true;
  }
  return match;
}

/** Compares in constant time, so the answer's speed gives nothing away. */
function sameText(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Records a charge fetched from Tap, booking the classes if it was paid. Returns the payment's status. */
export async function settle(admin: SupabaseClient, charge: TapCharge): Promise<string> {
  const { data, error } = await admin.rpc("settle_payment", {
    p_payment_id: charge.reference?.order,
    p_charge_id: charge.id,
    p_tap_status: charge.status,
    p_amount: charge.amount,
    p_currency: charge.currency,
    p_live_mode: charge.live_mode ?? null,
  });
  if (error) throw new Error(`Couldn't settle ${charge.id}: ${error.message}`);
  return data;
}
