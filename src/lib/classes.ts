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

/** Change this to show prices in another currency (e.g. "KWD", "EUR"). */
export const CURRENCY = "USD";

export const CLASSES: GymClass[] = [
  {
    id: "crossfit",
    name: "CrossFit",
    description:
      "High-intensity functional training: barbells, kettlebells, gymnastics and a daily WOD.",
    duration: 60,
    price: 20,
    capacity: 16,
    level: "All levels",
    color: "#ef4444",
  },
  {
    id: "pilates",
    name: "Pilates",
    description:
      "Mat-based Pilates for core strength, posture and control. Low impact, high focus.",
    duration: 50,
    price: 18,
    capacity: 12,
    level: "All levels",
    color: "#a855f7",
  },
  {
    id: "yoga",
    name: "Yoga Flow",
    description: "Vinyasa flow linking breath and movement to build mobility and calm.",
    duration: 60,
    price: 15,
    capacity: 20,
    level: "Beginner friendly",
    color: "#0ea5e9",
  },
  {
    id: "hiit",
    name: "HIIT",
    description: "Short, intense intervals to boost conditioning. Expect to sweat.",
    duration: 45,
    price: 15,
    capacity: 20,
    level: "Intermediate",
    color: "#f97316",
  },
  {
    id: "spin",
    name: "Spin",
    description: "Indoor cycling to music, with climbs, sprints and steady endurance blocks.",
    duration: 45,
    price: 14,
    capacity: 24,
    level: "All levels",
    color: "#eab308",
  },
  {
    id: "boxing",
    name: "Boxing",
    description: "Pad work, bag rounds and footwork drills. Gloves provided.",
    duration: 60,
    price: 18,
    capacity: 14,
    level: "All levels",
    color: "#64748b",
  },
];

/** Weekly timetable. days: 0 = Sunday … 6 = Saturday. */
const TIMETABLE: { classId: string; days: number[]; time: string; coach: string }[] = [
  { classId: "crossfit", days: [1, 3, 5], time: "06:30", coach: "Jordan" },
  { classId: "crossfit", days: [2, 4], time: "18:00", coach: "Sam" },
  { classId: "crossfit", days: [6], time: "09:00", coach: "Jordan" },
  { classId: "pilates", days: [1, 3, 5], time: "09:30", coach: "Lena" },
  { classId: "pilates", days: [2, 4], time: "19:00", coach: "Lena" },
  { classId: "pilates", days: [0], time: "10:00", coach: "Aya" },
  { classId: "yoga", days: [0, 6], time: "08:00", coach: "Aya" },
  { classId: "yoga", days: [2, 4], time: "07:00", coach: "Aya" },
  { classId: "hiit", days: [1, 3], time: "12:15", coach: "Sam" },
  { classId: "hiit", days: [5], time: "17:30", coach: "Chris" },
  { classId: "spin", days: [2, 4, 6], time: "06:45", coach: "Chris" },
  { classId: "spin", days: [1], time: "18:30", coach: "Chris" },
  { classId: "boxing", days: [3, 5], time: "19:00", coach: "Rami" },
  { classId: "boxing", days: [6], time: "11:00", coach: "Rami" },
];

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

/** Stand-in for other members' bookings until there is a real backend. */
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
