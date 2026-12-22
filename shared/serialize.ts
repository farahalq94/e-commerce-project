import { getClass } from "./classes";
import type { Json, TablesInsert } from "./database.types";
import { uid } from "./id";
import { todayISO } from "./stats";
import type { AppData, Booking, ClassSession, Workout, WorkoutExercise, WorkoutSet } from "./types";

/** Converts between database rows, export files and the app's own types. */

export const EMPTY: AppData = {
  workouts: [],
  unit: "kg",
  restSeconds: 90,
  rest: { endsAt: null, total: 0 },
  cart: [],
  bookings: [],
};

/* ---------- parsing (tolerates old, imported or hand-edited data) ---------- */

type Obj = Record<string, unknown>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
export const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): Obj[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];
const id = (v: unknown) => (UUID.test(str(v)) ? str(v) : uid());
export const ms = (iso: string | null) => (iso ? Date.parse(iso) || null : null);

function normalizeSet(s: Obj): WorkoutSet {
  return { id: id(s.id), weight: num(s.weight), reps: num(s.reps), done: s.done === true };
}

function normalizeExercise(e: Obj): WorkoutExercise {
  return { id: id(e.id), name: str(e.name), sets: arr(e.sets).map(normalizeSet) };
}

export function normalizeWorkout(w: Obj): Workout {
  const date = str(w.date);
  const timer = obj(w.timer);
  return {
    id: id(w.id),
    name: str(w.name, "Workout"),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO(),
    notes: str(w.notes),
    createdAt: num(w.createdAt) ?? 0,
    timer: { elapsedMs: num(timer.elapsedMs) ?? 0, startedAt: num(timer.startedAt) },
    exercises: arr(w.exercises).map(normalizeExercise),
  };
}

export function normalizeSession(s: Obj): ClassSession | null {
  const session = {
    id: str(s.id),
    classId: str(s.classId),
    date: str(s.date),
    time: str(s.time),
    coach: str(s.coach),
  };
  const valid =
    session.id &&
    getClass(session.classId) &&
    /^\d{4}-\d{2}-\d{2}$/.test(session.date) &&
    /^\d{2}:\d{2}$/.test(session.time);
  return valid ? session : null;
}

export function normalizeBooking(b: Obj): Booking | null {
  const session = normalizeSession(obj(b.session));
  if (!session) return null;
  const attendee = obj(b.attendee);
  return {
    id: id(b.id),
    session,
    price: num(b.price) ?? 0,
    attendee: { name: str(attendee.name), email: str(attendee.email) },
    bookedAt: num(b.bookedAt) ?? 0,
  };
}

/** Parses an export file or the pre-account localStorage data. */
export function parseExport(raw: string): AppData {
  const d = obj(JSON.parse(raw));
  return {
    workouts: arr(d.workouts).map(normalizeWorkout),
    unit: d.unit === "lb" ? "lb" : "kg",
    restSeconds: num(d.restSeconds) || EMPTY.restSeconds,
    rest: EMPTY.rest,
    cart: arr(d.cart).map(normalizeSession).filter((s) => s !== null),
    bookings: arr(d.bookings).map(normalizeBooking).filter((b) => b !== null),
  };
}

/* ---------- rows <-> app types ---------- */

export function workoutRow(w: Workout, userId: string): TablesInsert<"workouts"> {
  return {
    id: w.id,
    user_id: userId,
    name: w.name,
    date: w.date,
    notes: w.notes,
    timer_elapsed_ms: Math.round(w.timer.elapsedMs),
    timer_started_at: w.timer.startedAt ? new Date(w.timer.startedAt).toISOString() : null,
    exercises: w.exercises as unknown as NonNullable<Json>,
    created_at: new Date(w.createdAt || Date.now()).toISOString(),
  };
}

export function cartRow(s: ClassSession, userId: string): TablesInsert<"cart_items"> {
  return {
    user_id: userId,
    session_id: s.id,
    class_id: s.classId,
    date: s.date,
    time: s.time,
    coach: s.coach,
  };
}

export function bookingRow(b: Booking, userId: string): TablesInsert<"bookings"> {
  return {
    id: b.id,
    user_id: userId,
    session_id: b.session.id,
    class_id: b.session.classId,
    date: b.session.date,
    time: b.session.time,
    coach: b.session.coach,
    price: b.price,
    attendee_name: b.attendee.name,
    attendee_email: b.attendee.email,
    booked_at: new Date(b.bookedAt || Date.now()).toISOString(),
  };
}
