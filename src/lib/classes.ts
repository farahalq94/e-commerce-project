import gym from "../../supabase/functions/_shared/gym-classes.json";
import { toISO } from "./stats";
import type { ClassSession } from "./types";

export interface GymClass {
  id: string;
  name: string;
  description: string;
  duration: number;
  price: number;
  capacity: number;
  level: string;
  color: string;
}

/**
 * Classes, prices and the weekly timetable live in one file, shared with the
 * "available-classes" Supabase Edge Function. Edit them there.
 * timetable days: 0 = Sunday … 6 = Saturday.
 */
export const CURRENCY: string = gym.currency;
export const CLASSES: GymClass[] = gym.classes;
const TIMETABLE: { classId: string; days: number[]; time: string; coach: string }[] = gym.timetable;

export const getClass = (id: string) => CLASSES.find((c) => c.id === id);

export function sessionStart(s: ClassSession) {
  const [y, m, d] = s.date.split("-").map(Number);
  const [hh, mm] = s.time.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

export const isUpcoming = (s: ClassSession) => sessionStart(s).getTime() > Date.now();

/** Sessions starting from now through the next `days` days, in time order. */
export function upcomingSessions(days = 7): ClassSession[] {
  const now = new Date();
  const out: ClassSession[] = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const date = toISO(day);
    for (const slot of TIMETABLE) {
      if (!slot.days.includes(day.getDay())) continue;
      const s: ClassSession = {
        id: `${slot.classId}-${date}-${slot.time}`,
        classId: slot.classId,
        date,
        time: slot.time,
        coach: slot.coach,
      };
      if (sessionStart(s) > now) out.push(s);
    }
  }
  return out.sort((a, b) => sessionStart(a).getTime() - sessionStart(b).getTime());
}

/** Stand-in for other members' bookings. Same formula as the Edge Function. */
function othersBooked(s: ClassSession, capacity: number) {
  let h = 0;
  for (const ch of s.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Math.min(capacity, h % (capacity + 3));
}

export function spotsLeft(s: ClassSession, bookedByMe: boolean) {
  const cls = getClass(s.classId);
  if (!cls) return 0;
  return Math.max(0, cls.capacity - othersBooked(s, cls.capacity) - (bookedByMe ? 1 : 0));
}

export const money = (n: number) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: CURRENCY }).format(n);

export function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}
