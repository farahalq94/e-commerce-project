// The class timetable, as the Edge Functions read it.
import gym from "./gym-classes.json" with { type: "json" };

export type GymClass = (typeof gym.classes)[number];
export { gym };

/** Same stand-in for other members' bookings as the apps (shared/classes.ts). */
export function othersBooked(sessionId: string, capacity: number) {
  let h = 0;
  for (const ch of sessionId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Math.min(capacity, h % (capacity + 3));
}

/** Year, month, day, hour and minute of an instant, as seen in a time zone. */
export function partsIn(timeZone: string, instant: Date) {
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
export function zonedInstant(timeZone: string, y: number, m: number, d: number, hh: number, mm: number) {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const seen = partsIn(timeZone, new Date(guess));
  const offset = Date.UTC(seen.y, seen.m - 1, seen.d, seen.hh, seen.mm) - guess;
  return new Date(guess - offset);
}

/** Looks a session up in the timetable: its class and coach, or null if it isn't a real, upcoming one. */
export function findSession(s: { class_id: string; date: string; time: string }, now = new Date()) {
  const cls = gym.classes.find((c) => c.id === s.class_id);
  const [y, m, d] = s.date.split("-").map(Number);
  const [hh, mm] = s.time.split(":").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const slot = gym.timetable.find((t) => t.classId === s.class_id && t.time === s.time && t.days.includes(weekday));
  if (!cls || !slot) return null;
  const startsAt = zonedInstant(gym.timeZone, y, m, d, hh, mm).getTime();
  if (startsAt <= now.getTime() || startsAt > now.getTime() + 15 * 86_400_000) return null;
  return { id: `${cls.id}-${s.date}-${s.time}`, cls, coach: slot.coach };
}
