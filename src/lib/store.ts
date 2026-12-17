"use client";

import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { getClass, isUpcoming } from "./classes";
import { primeAudio } from "./sound";
import { todayISO } from "./stats";
import { createClient } from "./supabase/client";
import type { Json, TablesInsert } from "./supabase/database.types";
import type {
  AppData,
  Booking,
  ClassSession,
  RestState,
  Unit,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from "./types";

/**
 * App state lives in memory and is saved to Supabase for the signed-in user.
 * Every action updates memory first (so the UI is instant), then writes to the
 * database in the background. Workout edits are debounced and saved in order.
 * The rest timer is per-device and stays in localStorage.
 */

export type AuthStatus = "loading" | "signed-out" | "ready";
export type Role = "member" | "admin";

interface State {
  status: AuthStatus;
  user: { id: string; email: string } | null;
  /** From the profiles table; "member" until it loads */
  role: Role;
  data: AppData;
  /** Last failed save or load, shown in a banner */
  error: string | null;
}

const REST_KEY = "gym-tracker:rest";
/** Data saved before accounts existed; uploaded once on first sign-in. */
const LEGACY_KEY = "gym-tracker:v1";

const EMPTY: AppData = {
  workouts: [],
  unit: "kg",
  restSeconds: 90,
  rest: { endsAt: null, total: 0 },
  cart: [],
  bookings: [],
};
const SERVER_STATE: State = { status: "loading", user: null, role: "member", data: EMPTY, error: null };

let state: State = SERVER_STATE;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function setData(update: (d: AppData) => AppData) {
  set({ data: update(state.data) });
}

let client: ReturnType<typeof createClient> | null = null;
const db = () => (client ??= createClient());

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/* ---------- parsing (tolerates old, imported or hand-edited data) ---------- */

type Obj = Record<string, unknown>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): Obj[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];
const id = (v: unknown) => (UUID.test(str(v)) ? str(v) : uid());
const ms = (iso: string | null) => (iso ? Date.parse(iso) || null : null);

function normalizeSet(s: Obj): WorkoutSet {
  return { id: id(s.id), weight: num(s.weight), reps: num(s.reps), done: s.done === true };
}

function normalizeExercise(e: Obj): WorkoutExercise {
  return { id: id(e.id), name: str(e.name), sets: arr(e.sets).map(normalizeSet) };
}

function normalizeWorkout(w: Obj): Workout {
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
    id: id(b.id),
    session,
    price: num(b.price) ?? 0,
    attendee: { name: str(attendee.name), email: str(attendee.email) },
    bookedAt: num(b.bookedAt) ?? 0,
  };
}

/** Parses an export file or the pre-account localStorage data. */
function parseExport(raw: string): AppData {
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

function workoutRow(w: Workout, userId: string): TablesInsert<"workouts"> {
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

function cartRow(s: ClassSession, userId: string): TablesInsert<"cart_items"> {
  return {
    user_id: userId,
    session_id: s.id,
    class_id: s.classId,
    date: s.date,
    time: s.time,
    coach: s.coach,
  };
}

function bookingRow(b: Booking, userId: string): TablesInsert<"bookings"> {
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

/* ---------- loading ---------- */

let started = false;

function start() {
  if (started || typeof window === "undefined") return;
  started = true;

  try {
    const rest = obj(JSON.parse(localStorage.getItem(REST_KEY) ?? "{}"));
    setData((d) => ({ ...d, rest: { endsAt: num(rest.endsAt), total: num(rest.total) ?? 0 } }));
  } catch {
    // ignore a corrupt rest entry
  }

  db().auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    if (!user) {
      set({ status: "signed-out", user: null, role: "member", data: { ...EMPTY, rest: state.data.rest }, error: null });
      return;
    }
    if (state.user?.id === user.id && state.status !== "signed-out") return; // token refresh
    // Supabase advises not awaiting its own calls inside this callback.
    setTimeout(() => void load(user), 0);
  });

  window.addEventListener("pagehide", () => void flushAll());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushAll();
  });
}

async function load(user: User) {
  set({ status: "loading", user: { id: user.id, email: user.email ?? "" }, role: "member", error: null });
  try {
    await uploadLegacyData(user.id);
    // Filter by user_id even though security rules already do: admins may read
    // everyone's bookings, and those belong on the Admin page, not in "My bookings".
    const [workouts, settings, cart, bookings, profile] = await Promise.all([
      db().from("workouts").select("*").eq("user_id", user.id),
      db().from("user_settings").select("*").eq("user_id", user.id).maybeSingle(),
      db().from("cart_items").select("*").eq("user_id", user.id).order("added_at"),
      db().from("bookings").select("*").eq("user_id", user.id),
      db().from("profiles").select("role").eq("user_id", user.id).maybeSingle(),
    ]);
    const failed = [workouts, settings, cart, bookings, profile].find((r) => r.error)?.error;
    if (failed) throw failed;
    if (state.user?.id !== user.id) return; // signed out meanwhile

    set({
      status: "ready",
      role: profile.data?.role === "admin" ? "admin" : "member",
      data: {
        workouts: (workouts.data ?? []).map((r) =>
          normalizeWorkout({
            id: r.id,
            name: r.name,
            date: r.date,
            notes: r.notes,
            createdAt: ms(r.created_at),
            timer: { elapsedMs: r.timer_elapsed_ms, startedAt: ms(r.timer_started_at) },
            exercises: r.exercises,
          }),
        ),
        unit: settings.data?.unit === "lb" ? "lb" : "kg",
        restSeconds: settings.data?.rest_seconds ?? EMPTY.restSeconds,
        rest: state.data.rest,
        cart: (cart.data ?? [])
          .map((r) =>
            normalizeSession({ id: r.session_id, classId: r.class_id, date: r.date, time: r.time, coach: r.coach }),
          )
          .filter((s) => s !== null),
        bookings: (bookings.data ?? [])
          .map((r) =>
            normalizeBooking({
              id: r.id,
              session: { id: r.session_id, classId: r.class_id, date: r.date, time: r.time, coach: r.coach },
              price: Number(r.price),
              attendee: { name: r.attendee_name, email: r.attendee_email },
              bookedAt: ms(r.booked_at),
            }),
          )
          .filter((b) => b !== null),
      },
    });
  } catch (e) {
    set({ status: "ready", error: `Couldn't load your data. ${message(e)}` });
  }
}

/** Moves workouts saved in this browser before sign-in existed into the account, once. */
async function uploadLegacyData(userId: string) {
  const raw = localStorage.getItem(LEGACY_KEY);
  if (!raw) return;
  let data: AppData;
  try {
    data = parseExport(raw);
  } catch {
    localStorage.removeItem(LEGACY_KEY);
    return;
  }
  const results = await Promise.all([
    data.workouts.length &&
      db()
        .from("workouts")
        .upsert(data.workouts.map((w) => workoutRow(w, userId)), { ignoreDuplicates: true }),
    data.bookings.length &&
      db()
        .from("bookings")
        .upsert(data.bookings.map((b) => bookingRow(b, userId)), {
          onConflict: "user_id,session_id",
          ignoreDuplicates: true,
        }),
    data.cart.length &&
      db()
        .from("cart_items")
        .upsert(data.cart.map((s) => cartRow(s, userId)), { ignoreDuplicates: true }),
    db()
      .from("user_settings")
      .upsert(
        { user_id: userId, unit: data.unit, rest_seconds: data.restSeconds },
        { ignoreDuplicates: true },
      ),
  ]);
  const failed = results.find((r) => r && r.error);
  if (failed && failed.error) throw failed.error;
  localStorage.removeItem(LEGACY_KEY);
}

/* ---------- saving ---------- */

function message(e: unknown) {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
}

/** Runs a database write in the background and reports a failure in the banner. */
function save(label: string, op: () => PromiseLike<{ error: { message: string } | null }>) {
  return Promise.resolve()
    .then(op)
    .then(
      ({ error }) => {
        if (error) throw error;
      },
    )
    .catch((e) => {
      console.error(`Gym Tracker: couldn't ${label}`, e);
      set({ error: `Couldn't ${label}. ${message(e)}` });
    });
}

const userId = () => state.user?.id;

/** One write chain per workout, so saves for the same workout land in order. */
const chains = new Map<string, Promise<void>>();
const pendingSaves = new Map<string, ReturnType<typeof setTimeout>>();

function queue(workoutId: string, label: string, op: () => PromiseLike<{ error: { message: string } | null }>) {
  const next = (chains.get(workoutId) ?? Promise.resolve()).then(() => save(label, op));
  chains.set(workoutId, next);
  return next;
}

function saveWorkoutNow(workoutId: string) {
  clearTimeout(pendingSaves.get(workoutId));
  pendingSaves.delete(workoutId);
  return queue(workoutId, "save your workout", () => {
    const w = state.data.workouts.find((x) => x.id === workoutId);
    const user = userId();
    if (!w || !user) return Promise.resolve({ error: null });
    return db().from("workouts").upsert(workoutRow(w, user));
  });
}

function saveWorkoutSoon(workoutId: string) {
  clearTimeout(pendingSaves.get(workoutId));
  pendingSaves.set(
    workoutId,
    setTimeout(() => void saveWorkoutNow(workoutId), 600),
  );
}

/** Sends any edits still waiting on the debounce. */
export function flushAll() {
  [...pendingSaves.keys()].forEach((wid) => void saveWorkoutNow(wid));
  return Promise.all(chains.values()).then(() => undefined);
}

/* ---------- hooks ---------- */

function subscribe(cb: () => void) {
  start();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useAppData() {
  return useSyncExternalStore(subscribe, () => state.data, () => SERVER_STATE.data);
}

export function useAuth() {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}

/** The signed-in user's role: "admin" or "member". */
export function useRole(): Role {
  return useSyncExternalStore(subscribe, () => state.role, () => "member");
}

/** True once the signed-in user's data has loaded. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => state.status === "ready",
    () => false,
  );
}

export function dismissError() {
  set({ error: null });
}

/* ---------- auth ---------- */

export async function signIn(email: string, password: string) {
  const { error } = await db().auth.signInWithPassword({ email, password });
  return error?.message ?? null;
}

export async function signUp(email: string, password: string) {
  const { data, error } = await db().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) return { error: error.message, needsConfirmation: false };
  return { error: null, needsConfirmation: !data.session };
}

export async function signOut() {
  await flushAll();
  await db().auth.signOut();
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
  void saveWorkoutNow(workout.id);
  return workout;
}

export function updateWorkout(id: string, fn: (w: Workout) => Workout) {
  setData((d) => ({
    ...d,
    workouts: d.workouts.map((w) => (w.id === id ? fn(w) : w)),
  }));
  saveWorkoutSoon(id);
}

export function deleteWorkout(id: string) {
  clearTimeout(pendingSaves.get(id));
  pendingSaves.delete(id);
  setData((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) }));
  void queue(id, "delete the workout", () => db().from("workouts").delete().eq("id", id));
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

/* ---------- settings ---------- */

function saveSettings() {
  const user = userId();
  if (!user) return;
  const { unit, restSeconds } = state.data;
  void save("save your settings", () =>
    db().from("user_settings").upsert({ user_id: user, unit, rest_seconds: restSeconds }),
  );
}

export function setUnit(unit: Unit) {
  setData((d) => ({ ...d, unit }));
  saveSettings();
}

export function setRestSeconds(restSeconds: number) {
  setData((d) => ({ ...d, restSeconds }));
  saveSettings();
}

/* ---------- rest timer (this device only) ---------- */

function setRest(rest: RestState) {
  setData((d) => ({ ...d, rest }));
  try {
    localStorage.setItem(REST_KEY, JSON.stringify(rest));
  } catch {
    // storage full or blocked: the timer still runs for this page
  }
}

export function startRest(seconds?: number) {
  primeAudio();
  const total = seconds ?? state.data.restSeconds;
  setRest({ endsAt: Date.now() + total * 1000, total });
}

export function adjustRest(deltaSeconds: number) {
  const { rest } = state.data;
  if (!rest.endsAt) return;
  setRest({
    endsAt: Math.max(Date.now(), rest.endsAt + deltaSeconds * 1000),
    total: Math.max(1, rest.total + deltaSeconds),
  });
}

export function stopRest() {
  setRest({ endsAt: null, total: 0 });
}

/* ---------- classes: cart & bookings ---------- */

export function addToCart(session: ClassSession) {
  const user = userId();
  if (!user || state.data.cart.some((s) => s.id === session.id)) return;
  setData((d) => ({ ...d, cart: [...d.cart, session] }));
  void save("add the class to your cart", () =>
    db().from("cart_items").upsert(cartRow(session, user), { ignoreDuplicates: true }),
  );
}

export function removeFromCart(sessionId: string) {
  setData((d) => ({ ...d, cart: d.cart.filter((s) => s.id !== sessionId) }));
  void save("remove the class from your cart", () =>
    db().from("cart_items").delete().eq("session_id", sessionId),
  );
}

/** Books every upcoming class in the cart and empties it. Returns the new bookings. */
export function checkoutCart(attendee: { name: string; email: string }): Booking[] {
  const user = userId();
  if (!user) return [];
  const { cart, bookings } = state.data;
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
  void save("book your classes", async () => {
    if (created.length) {
      const { error } = await db()
        .from("bookings")
        .upsert(created.map((b) => bookingRow(b, user)), {
          onConflict: "user_id,session_id",
          ignoreDuplicates: true,
        });
      if (error) return { error };
    }
    return db().from("cart_items").delete().eq("user_id", user);
  });
  return created;
}

export function cancelBooking(id: string) {
  setData((d) => ({ ...d, bookings: d.bookings.filter((b) => b.id !== id) }));
  void save("cancel the booking", () => db().from("bookings").delete().eq("id", id));
}

/* ---------- backup ---------- */

export function exportJSON() {
  const { workouts, unit, restSeconds, cart, bookings } = state.data;
  return JSON.stringify({ workouts, unit, restSeconds, cart, bookings }, null, 2);
}

/** Replaces all workouts in the account with the file's. Returns the workout count. */
export function importJSON(text: string) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.workouts)) throw new Error("Invalid file");
  const user = userId();
  if (!user) throw new Error("Not signed in");
  const data = parseExport(text);
  [...pendingSaves.values()].forEach(clearTimeout);
  pendingSaves.clear();
  setData((cur) => ({ ...cur, workouts: data.workouts, unit: data.unit, restSeconds: data.restSeconds }));
  void save("import your workouts", async () => {
    const del = await db().from("workouts").delete().eq("user_id", user);
    if (del.error) return del;
    if (!data.workouts.length) return { error: null };
    return db()
      .from("workouts")
      .upsert(data.workouts.map((w) => workoutRow(w, user)));
  });
  saveSettings();
  return data.workouts.length;
}
