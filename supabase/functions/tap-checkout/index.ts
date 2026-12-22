// Supabase Edge Function: tap-checkout
//
// POST /functions/v1/tap-checkout   (signed-in users only)
//
// Start paying for the classes in the cart:
//   { "name", "email", "expected_total", "from": "web" | "app" }  ->  { "payment_id", "url" }
//   Open the url: it is Tap's own payment page, so card details never reach us.
// Ask how a payment went (a safety net in case Tap's webhook is late):
//   { "payment_id" }  ->  { "status": "pending" | "paid" | "failed" }
//
// Classes and prices come from the server's cart and timetable, never from the request.
// Secrets: TAP_SECRET_KEY, and SITE_URL if the website moves.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { findSession, gym, othersBooked } from "../_shared/schedule.ts";
import { createCharge, getCharge, settle } from "../_shared/tap.ts";

const SITE = "https://gym-tracker-alpha-liart.vercel.app";
const LOCAL = "http://localhost:3000";
const PAY_WITHIN_MINUTES = 15;
const HOLD_MINUTES = 20; // a little longer, so a spot isn't resold while someone pays
const USER_LIMIT_PER_HOUR = 15;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
const politeError = (status: number, message: string) => json({ error: message }, status);
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return politeError(405, "Sorry, send a POST request.");
  if (!Deno.env.get("TAP_SECRET_KEY")) return politeError(503, "Sorry, online payment isn't set up yet.");

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) ?? {};
  } catch {
    return politeError(400, "Sorry, we couldn't read your request.");
  }

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: auth } = token ? await admin.auth.getUser(token) : { data: { user: null } };
  const user = auth.user;
  if (!user) return politeError(401, "Please sign in to pay.");

  // How did it go?
  if (body.payment_id !== undefined) {
    if (typeof body.payment_id !== "string" || !UUID.test(body.payment_id)) {
      return politeError(400, "Sorry, that isn't a payment.");
    }
    const { data: p, error } = await admin
      .from("payments")
      .select("status, tap_charge_id")
      .eq("id", body.payment_id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return politeError(503, "Sorry, we couldn't check your payment just now.");
    if (!p) return politeError(404, "Sorry, we couldn't find that payment.");
    if (p.status === "paid" || !p.tap_charge_id) return json({ status: p.status });
    try {
      return json({ status: await settle(admin, await getCharge(p.tap_charge_id)) });
    } catch (err) {
      console.error("Payment check failed", err instanceof Error ? err.message : err);
      return json({ status: p.status });
    }
  }

  // Start a payment.
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!name || name.length > 100 || email.length > 200 || !/^\S+@\S+\.\S+$/.test(email)) {
    return politeError(400, "Enter your full name and a valid email.");
  }

  const [cart, mine, recent] = await Promise.all([
    admin.from("cart_items").select("session_id, class_id, date, time").eq("user_id", user.id),
    admin.from("bookings").select("session_id").eq("user_id", user.id),
    admin.from("payments").select("id").eq("user_id", user.id).gte("created_at", minutesAgo(60)),
  ]);
  const busy = "Sorry, we couldn't start your payment just now. Please try again in a moment.";
  if (cart.error || mine.error || recent.error) return politeError(503, busy);
  if (recent.data.length >= USER_LIMIT_PER_HOUR) {
    return politeError(429, "You've started a lot of payments in the last hour. Please try again a little later.");
  }

  const already = new Set(mine.data.map((b) => b.session_id));
  const found = cart.data
    .map((row) => findSession(row))
    .filter((s) => s !== null)
    .filter((s) => !already.has(s.id));
  const chosen = [...new Map(found.map((s) => [s.id, s])).values()];
  if (!chosen.length) return politeError(400, "There's nothing left to pay for in your cart.");

  const total = Number(chosen.reduce((n, s) => n + s.cls.price, 0).toFixed(3));
  if (typeof body.expected_total !== "number" || Math.abs(body.expected_total - total) > 0.0005) {
    return politeError(409, "Your cart or our prices have changed. Please reload, check the total and try again.");
  }

  // Is there still room, counting people who are paying right now?
  const [booked, paying] = await Promise.all([
    admin.from("bookings").select("session_id").in("session_id", chosen.map((s) => s.id)),
    admin.from("payments").select("user_id, sessions").eq("status", "pending").gte("created_at", minutesAgo(HOLD_MINUTES)),
  ]);
  if (booked.error || paying.error) return politeError(503, busy);
  const taken = new Map<string, number>();
  const take = (id: string) => taken.set(id, (taken.get(id) ?? 0) + 1);
  for (const b of booked.data) take(b.session_id);
  for (const p of paying.data) {
    if (p.user_id !== user.id) for (const s of p.sessions as { session_id: string }[]) take(s.session_id);
  }
  const full = chosen.find((s) => s.cls.capacity - othersBooked(s.id, s.cls.capacity) - (taken.get(s.id) ?? 0) < 1);
  if (full) return politeError(409, `Sorry, ${full.cls.name} is now full. Remove it from your cart to continue.`);

  const { data: payment, error } = await admin
    .from("payments")
    .insert({
      user_id: user.id,
      amount: total,
      currency: gym.currency,
      attendee_name: name,
      attendee_email: email,
      sessions: chosen.map((s) => ({
        session_id: s.id,
        class_id: s.cls.id,
        date: s.id.slice(s.cls.id.length + 1, -6),
        time: s.id.slice(-5),
        coach: s.coach,
        price: s.cls.price,
      })),
    })
    .select("id")
    .single();
  if (error) {
    console.error("Couldn't save the payment", error.message);
    return politeError(503, busy);
  }

  const site = req.headers.get("Origin") === LOCAL ? LOCAL : (Deno.env.get("SITE_URL") ?? SITE);
  const [first, ...rest] = name.split(/\s+/);
  try {
    const charge = await createCharge({
      amount: total,
      currency: gym.currency,
      threeDSecure: true,
      customer_initiated: true,
      description: `Gym Tracker: ${chosen.length} class${chosen.length === 1 ? "" : "es"}`,
      reference: { transaction: payment.id, order: payment.id, idempotent: payment.id },
      customer: { first_name: first, last_name: rest.join(" "), email },
      source: { id: "src_all" },
      transaction: { expiry: { period: PAY_WITHIN_MINUTES, type: "MINUTE" } },
      post: { url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/tap-webhook` },
      redirect: { url: body.from === "app" ? `${site}/payment-done` : `${site}/payment?id=${payment.id}` },
    });
    if (!charge.transaction?.url) throw new Error(`No payment page for ${charge.id}, status ${charge.status}`);
    const saved = await admin.from("payments").update({ tap_charge_id: charge.id, tap_status: charge.status }).eq("id", payment.id);
    // The webhook can still settle it by our reference, so carry on.
    if (saved.error) console.error("Couldn't save the charge id", charge.id, saved.error.message);
    return json({ payment_id: payment.id, url: charge.transaction.url });
  } catch (err) {
    console.error("Tap charge failed", err instanceof Error ? err.message : err);
    await admin.from("payments").update({ status: "failed" }).eq("id", payment.id).eq("status", "pending");
    return politeError(502, busy);
  }
});
