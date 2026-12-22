import { getClass, isUpcoming, type GymClass, money } from "./classes";
import { daysAgoISO, workoutSetCount, workoutVolume } from "./stats";
import type { Booking, ClassSession, Workout } from "./types";

export const WEEKLY_GOAL = 4;

export const NO_STATS = { total: 0, week: 0, volume: 0, sets: 0 };

export function homeStats(workouts: Workout[]): typeof NO_STATS {
  const weekStart = daysAgoISO(6);
  return {
    total: workouts.length,
    week: workouts.filter((w) => w.date >= weekStart).length,
    volume: workouts.reduce((n, w) => n + workoutVolume(w), 0),
    sets: workouts.reduce((n, w) => n + workoutSetCount(w), 0),
  };
}

export interface DaySets {
  iso: string;
  sets: number;
  label: string;
  today: boolean;
}

/** Sets per day over the last 7 days, oldest first. */
export function setsPerDay(workouts: Workout[]): DaySets[] {
  return [6, 5, 4, 3, 2, 1, 0].map((ago) => {
    const iso = daysAgoISO(ago);
    const sets = workouts.filter((w) => w.date === iso).reduce((n, w) => n + workoutSetCount(w), 0);
    const label = new Date(`${iso}T00:00`).toLocaleDateString(undefined, { weekday: "narrow" });
    return { iso, sets, label, today: ago === 0 };
  });
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function weeklyGoalText(done: number) {
  const left = WEEKLY_GOAL - done;
  if (left <= 0) return "Weekly goal reached. Beautiful work.";
  return `${left} more ${left === 1 ? "session" : "sessions"} to your goal`;
}

export interface CartLine {
  session: ClassSession;
  cls: GymClass;
  /** Why it can't be booked, or null when it can */
  problem: string | null;
}

/** The cart with each class's details, and the total for what can still be booked. */
export function cartSummary(cart: ClassSession[], bookings: Booking[]) {
  const booked = new Set(bookings.map((b) => b.session.id));
  const lines: CartLine[] = cart.map((session) => ({
    session,
    cls: getClass(session.classId)!,
    problem: booked.has(session.id)
      ? "Already booked"
      : isUpcoming(session)
        ? null
        : "This class has already started",
  }));
  const bookable = lines.filter((l) => !l.problem);
  return { lines, count: bookable.length, total: bookable.reduce((n, l) => n + l.cls.price, 0) };
}

const byStart = (a: Booking, b: Booking) =>
  `${a.session.date} ${a.session.time}`.localeCompare(`${b.session.date} ${b.session.time}`);

/** Upcoming soonest first, past most recent first. */
export function splitBookings(bookings: Booking[]) {
  return {
    upcoming: bookings.filter((b) => isUpcoming(b.session)).sort(byStart),
    past: bookings.filter((b) => !isUpcoming(b.session)).sort((a, b) => byStart(b, a)),
  };
}

/** What to ask before cancelling, so nobody is surprised about their money. */
export const cancelQuestion = (b: Booking) =>
  `Cancel your ${getClass(b.session.classId)?.name ?? "class"} booking?` +
  (b.paymentId ? ` The gym will refund ${money(b.price)} to you.` : "");
