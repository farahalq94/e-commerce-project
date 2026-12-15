// Supabase Edge Function: available-classes
//
// GET /functions/v1/available-classes
//   ?days=7             how many days ahead, 1–14 (default 7, starting today)
//   &class=pilates      only this class (optional)
//   &tz=Asia/Dubai      time zone the timetable is read in (default UTC)
//   &include_full=true  also list sessions with no spots left (default: only open ones)
//
// Returns the upcoming class sessions with the spots still free. Public: no sign-in needed.
// Spots left = capacity − the site's stand-in for other members − real bookings in the
// bookings table. Only booking counts are read; no names or emails ever leave the database.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import gym from "../_shared/gym-classes.json" with { type: "json" };

type GymClass = (typeof gym.classes)[number];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MAX_DAYS = 14;

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", ...extra },
  });

const politeError = (status: number, message: string) => json({ error: message }, status);

/** Same stand-in for other members' bookings as the website (src/lib/classes.ts). */
function othersBooked(sessionId: string, capacity: number) {
  let h = 0;
  for (const ch of sessionId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Math.min(capacity, h % (capacity + 3));
}

/** Year, month, day, hour and minute of an instant, as seen in a time zone. */
function partsIn(timeZone: string, instant: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
      .formatToParts(instant)
      .map((x) => [x.type, Number(x.value)]),
  );
  return { y: p.year, m: p.month, d: p.day, hh: p.hour, mm: p.minute };
}

/** The instant a wall-clock time happens in a time zone. */
function zonedInstant(timeZone: string, y: number, m: number, d: number, hh: number, mm: number) {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const seen = partsIn(timeZone, new Date(guess));
  const offset = Date.UTC(seen.y, seen.m - 1, seen.d, seen.hh, seen.mm) - guess;
  return new Date(guess - offset);
}

const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "GET") return politeError(405, "Sorry, this address only answers GET requests.");

  const params = new URL(req.url).searchParams;

  const days = Number(params.get("days") ?? 7);
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) {
    return politeError(400, `Sorry, "days" must be a whole number from 1 to ${MAX_DAYS}.`);
  }

  const classFilter = params.get("class");
  let only: GymClass | undefined;
  if (classFilter) {
    only = gym.classes.find((c) => c.id === classFilter);
    if (!only) {
      return politeError(
        400,
        `Sorry, there's no class called "${classFilter}". Try one of: ${gym.classes.map((c) => c.id).join(", ")}.`,
      );
    }
  }

  const timeZone = params.get("tz") ?? "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
  } catch {
    return politeError(400, `Sorry, "${timeZone}" isn't a time zone we know. Try something like "Europe/London".`);
  }

  const includeFull = params.get("include_full") === "true";

  // 1. Every timetable slot from now through the chosen number of days.
  const now = new Date();
  const today = partsIn(timeZone, now);
  const slots = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(Date.UTC(today.y, today.m - 1, today.d + i));
    const [y, m, d] = [day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()];
    const date = iso(y, m, d);
    for (const slot of gym.timetable) {
      if (!slot.days.includes(day.getUTCDay())) continue;
      if (only && slot.classId !== only.id) continue;
      const cls = gym.classes.find((c) => c.id === slot.classId)!;
      const [hh, mm] = slot.time.split(":").map(Number);
      const startsAt = zonedInstant(timeZone, y, m, d, hh, mm);
      if (startsAt <= now) continue;
      slots.push({ cls, slot, date, weekday: WEEKDAYS[day.getUTCDay()], startsAt });
    }
  }

  // 2. How many real bookings each of those sessions has.
  const booked = new Map<string, number>();
  if (slots.length > 0) {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const { data, error } = await admin
      .from("bookings")
      .select("session_id")
      .in("session_id", [...new Set(slots.map((s) => `${s.cls.id}-${s.date}-${s.slot.time}`))]);
    if (error) {
      console.error("bookings lookup failed", error.message);
      return politeError(503, "Sorry, we couldn't check the bookings just now. Please try again in a moment.");
    }
    for (const row of data) booked.set(row.session_id, (booked.get(row.session_id) ?? 0) + 1);
  }

  // 3. Spots left, in time order.
  const sessions = slots
    .map(({ cls, slot, date, weekday, startsAt }) => {
      const id = `${cls.id}-${date}-${slot.time}`;
      const spotsLeft = Math.max(0, cls.capacity - othersBooked(id, cls.capacity) - (booked.get(id) ?? 0));
      return {
        id,
        class_id: cls.id,
        class_name: cls.name,
        level: cls.level,
        coach: slot.coach,
        date,
        weekday,
        time: slot.time,
        starts_at: startsAt.toISOString(),
        ends_at: new Date(startsAt.getTime() + cls.duration * 60_000).toISOString(),
        duration_minutes: cls.duration,
        price: cls.price,
        currency: gym.currency,
        capacity: cls.capacity,
        spots_left: spotsLeft,
        available: spotsLeft > 0,
      };
    })
    .filter((s) => includeFull || s.available)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  return json(
    {
      generated_at: now.toISOString(),
      time_zone: timeZone,
      days,
      class: only?.id ?? null,
      include_full: includeFull,
      count: sessions.length,
      sessions,
    },
    200,
    { "Cache-Control": "public, max-age=60" },
  );
});
