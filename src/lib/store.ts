"use client";

import { useSyncExternalStore } from "react";
import { getClass, isUpcoming } from "./classes";
import { primeAudio } from "./sound";
import { todayISO } from "./stats";
import type {
  AppData,
  Booking,
  ClassSession,
  Unit,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from "./types";

/**
 * All app data lives in localStorage under one key. Components read it with
 * useAppData(), which re-renders on every write (and on changes from other tabs).
 */
const KEY = "gym-tracker:v1";
const EMPTY: AppData = {
  workouts: [],
  unit: "kg",
  restSeconds: 90,
  rest: { endsAt: null, total: 0 },
  cart: [],
  bookings: [],
};

const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined;
let cache: AppData = EMPTY;

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/* ---------- parsing (tolerates old or hand-edited data) ---------- */

type Obj = Record<string, unknown>;
const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): Obj[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];

function normalizeSet(s: Obj): WorkoutSet {
  return {
    id: str(s.id) || uid(),
    weight: num(s.weight),
    reps: num(s.reps),
    done: s.done === true,
  };
}

function normalizeExercise(e: Obj): WorkoutExercise {
  return { id: str(e.id) || uid(), name: str(e.name), sets: arr(e.sets).map(normalizeSet) };
}

function normalizeWorkout(w: Obj): Workout {
  const date = str(w.date);
  const timer = obj(w.timer);
  return {
    id: str(w.id) || uid(),
    name: str(w.name, "Workout"),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO(),
    notes: str(w.notes),
    createdAt: num(w.createdAt) ?? 0,
    timer: { elapsedMs: num(timer.elapsedMs) ?? 0, startedAt: num(timer.startedAt) },
    exercises: arr(w.exercises).map(normalizeExercise),
  };
}

function normalizeSession(s: Obj): ClassSession | null {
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

function normalizeBooking(b: Obj): Booking | null {
  const session = normalizeSession(obj(b.session));
  if (!session) return null;
  const attendee = obj(b.attendee);
  return {
    id: str(b.id) || uid(),
    session,
    price: num(b.price) ?? 0,
    attendee: { name: str(attendee.name), email: str(attendee.email) },
    bookedAt: num(b.bookedAt) ?? 0,
  };
}

function parse(raw: string | null): AppData {
  if (!raw) return EMPTY;
  try {
    const d = obj(JSON.parse(raw));
    const rest = obj(d.rest);
    return {
      workouts: arr(d.workouts).map(normalizeWorkout),
      unit: d.unit === "lb" ? "lb" : "kg",
      restSeconds: num(d.restSeconds) || EMPTY.restSeconds,
      rest: { endsAt: num(rest.endsAt), total: num(rest.total) ?? 0 },
      cart: arr(d.cart).map(normalizeSession).filter((s) => s !== null),
      bookings: arr(d.bookings).map(normalizeBooking).filter((b) => b !== null),
    };
  } catch {
    return EMPTY;
  }
}

/* ---------- store plumbing ---------- */

function getSnapshot(): AppData {
  const raw = localStorage.getItem(KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = parse(raw);
  }
  return cache;
}

const getServerSnapshot = () => EMPTY;

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function setData(update: (d: AppData) => AppData) {
  const next = update(getSnapshot());
  const raw = JSON.stringify(next);
  localStorage.setItem(KEY, raw);
  cacheRaw = raw;
  cache = next;
  listeners.forEach((l) => l());
}

export function useAppData() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const noopSubscribe = () => () => {};
/** False during server render and hydration, true once localStorage is readable. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/* ---------- workouts ---------- */

function defaultName() {
  const h = new Date().getHours();
  if (h < 12) return "Morning workout";
  if (h < 17) return "Afternoon workout";
  return "Evening workout";
}

export function createWorkout(): Workout {
  const now = Date.now();
  const workout: Workout = {
    id: uid(),
    name: defaultName(),
    date: todayISO(),
    notes: "",
    createdAt: now,
    timer: { elapsedMs: 0, startedAt: now },
    exercises: [],
  };
  setData((d) => ({ ...d, workouts: [...d.workouts, workout] }));
  return workout;
}

export function updateWorkout(id: string, fn: (w: Workout) => Workout) {
  setData((d) => ({
    ...d,
    workouts: d.workouts.map((w) => (w.id === id ? fn(w) : w)),
  }));
}

export function deleteWorkout(id: string) {
  setData((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) }));
}

export function startWorkoutTimer(id: string) {
  updateWorkout(id, (w) =>
    w.timer.startedAt ? w : { ...w, timer: { ...w.timer, startedAt: Date.now() } },
  );
}

export function pauseWorkoutTimer(id: string) {
  updateWorkout(id, (w) =>
    w.timer.startedAt
      ? {
          ...w,
          timer: {
            elapsedMs: w.timer.elapsedMs + Math.max(0, Date.now() - w.timer.startedAt),
            startedAt: null,
          },
        }
      : w,
  );
}

export function resetWorkoutTimer(id: string) {
  updateWorkout(id, (w) => ({ ...w, timer: { elapsedMs: 0, startedAt: null } }));
}

export function setUnit(unit: Unit) {
  setData((d) => ({ ...d, unit }));
}

/* ---------- rest timer ---------- */

export function startRest(seconds?: number) {
  primeAudio();
  setData((d) => {
    const total = seconds ?? d.restSeconds;
    return { ...d, rest: { endsAt: Date.now() + total * 1000, total } };
  });
}

export function adjustRest(deltaSeconds: number) {
  setData((d) => {
    if (!d.rest.endsAt) return d;
    const endsAt = Math.max(Date.now(), d.rest.endsAt + deltaSeconds * 1000);
    return { ...d, rest: { endsAt, total: Math.max(1, d.rest.total + deltaSeconds) } };
  });
}

export function stopRest() {
  setData((d) => ({ ...d, rest: { endsAt: null, total: 0 } }));
}

export function setRestSeconds(restSeconds: number) {
  setData((d) => ({ ...d, restSeconds }));
}

/* ---------- classes: cart & bookings ---------- */

export function addToCart(session: ClassSession) {
  setData((d) =>
    d.cart.some((s) => s.id === session.id) ? d : { ...d, cart: [...d.cart, session] },
  );
}

export function removeFromCart(sessionId: string) {
  setData((d) => ({ ...d, cart: d.cart.filter((s) => s.id !== sessionId) }));
}

/** Books every upcoming class in the cart and empties it. Returns the new bookings. */
export function checkoutCart(attendee: { name: string; email: string }): Booking[] {
  const { cart, bookings } = getSnapshot();
  const booked = new Set(bookings.map((b) => b.session.id));
  const created: Booking[] = cart
    .filter((s) => isUpcoming(s) && !booked.has(s.id))
    .map((session) => ({
      id: uid(),
      session,
      price: getClass(session.classId)?.price ?? 0,
      attendee,
      bookedAt: Date.now(),
    }));
  setData((d) => ({ ...d, cart: [], bookings: [...d.bookings, ...created] }));
  return created;
}

export function cancelBooking(id: string) {
  setData((d) => ({ ...d, bookings: d.bookings.filter((b) => b.id !== id) }));
}

/* ---------- backup ---------- */

export function exportJSON() {
  return JSON.stringify(getSnapshot(), null, 2);
}

/** Replaces all data with the file's contents. Returns the workout count. */
export function importJSON(text: string) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.workouts)) throw new Error("Invalid file");
  const data = parse(text);
  setData(() => data);
  return data.workouts.length;
}
