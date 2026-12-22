// Supabase Edge Function: tap-webhook
//
// POST /functions/v1/tap-webhook   (called by Tap, not by the apps)
//
// Tap sends every finished charge here. The signature proves the message is Tap's; the charge is then
// fetched from Tap again, because the signature doesn't cover our own order reference. Safe to repeat.
// Deploy with JWT checks off: Tap has no Supabase account, and the signature does that job.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { getCharge, isFromTap, settle, type TapCharge } from "../_shared/tap.ts";

const reply = (status: number, message: string) => new Response(message, { status });

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405, "POST only");
  const secret = Deno.env.get("TAP_SECRET_KEY");
  if (!secret) return reply(503, "Payments aren't set up");

  let sent: TapCharge;
  try {
    sent = await req.json();
  } catch {
    return reply(400, "Not JSON");
  }
  if (typeof sent?.id !== "string" || !(await isFromTap(sent, req.headers.get("hashstring"), secret))) {
    console.error("Webhook refused: the signature doesn't match", typeof sent?.id === "string" ? sent.id : "");
    return reply(401, "Bad signature");
  }

  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const status = await settle(admin, await getCharge(sent.id));
    console.log("Webhook handled", sent.id, status);
    return reply(200, "OK");
  } catch (err) {
    console.error("Webhook failed", sent.id, err instanceof Error ? err.message : err);
    return reply(500, "Please try again");
  }
});
