import type { SupabaseClient } from "@supabase/supabase-js";
import { getClass, isUpcoming } from "./classes";
import type { Database } from "./database.types";
import { uid } from "./id";
import {
  bookingRow,
  cartRow,
  EMPTY,
  ms,
  normalizeBooking,
  normalizeSession,
  normalizeWorkout,
  num,
  obj,
  parseExport,
  workoutRow,
} from "./serialize";
import { todayISO } from "./stats";
import type { AppData, Booking, ClassSession, RestState, Unit, Workout } from "./types";

/**
 * The app's state, shared by the Next.js website and the Expo app.
 *
 * State lives in memory and is saved to Supabase for the signed-in user.
 * Every action updates memory first (so the UI is instant), then writes to the
 * database in the background. Workout edits are debounced and saved in order.
 * The rest timer is per-device and stays in local storage.
 *
 * This file knows nothing about React, the browser or React Native. Each app
 * passes in what differs (see StorePlatform) and adds its own hooks on top.
 */

export type AuthStatus = "loading" | "signed-out" | "ready";
export type Role = "member" | "admin";

export interface StoreState {
  status: AuthStatus;
  user: { id: string; email: string } | null;
  /** From the profiles table; "member" until it loads */
  role: Role;
  data: AppData;
  /** Last failed save or load, shown in a banner */
  error: string | null;
}

type Awaitable<T> = T | Promise<T>;

export interface StorePlatform {
  db: () => SupabaseClient<Database>;
  /** localStorage on the web, AsyncStorage on phones */
  storage: () => {
    getItem: (key: string) => Awaitable<string | null>;
    setItem: (key: string, value: string) => Awaitable<void>;
    removeItem: (key: string) => Awaitable<void>;
  };
  /** Calls `flush` whenever the app is about to be hidden or closed */
  onBackground: (flush: () => void) => void;
  /** Where the sign-up email's link leads; Supabase's site URL when left out */
  emailRedirectTo?: () => string;
  /** Runs inside the tap that starts a rest, e.g. to unlock audio */
  onRestStart?: () => void;
}

const REST_KEY = "gym-tracker:rest";
/** Data saved before accounts existed; uploaded once on first sign-in. */
const LEGACY_KEY = "gym-tracker:v1";

/** The state before anything has loaded, also used for server rendering. */
export const INITIAL_STATE: StoreState = {
  status: "loading",
  user: null,
  role: "member",
  data: EMPTY,
  error: null,
};

export type GymStore = ReturnType<typeof createGymStore>;

export function createGymStore(platform: StorePlatform) {
  const { db } = platform;
  const storage: ReturnType<StorePlatform["storage"]> = {
    getItem: (key) => platform.storage().getItem(key),
    setItem: (key, value) => platform.storage().setItem(key, value),
    removeItem: (key) => platform.storage().removeItem(key),
  };

  let state: StoreState = INITIAL_STATE;
  const listeners = new Set<() => void>();
  const getState = () => state;

  function set(patch: Partial<StoreState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  }

  function setData(update: (d: AppData) => AppData) {
    set({ data: update(state.data) });
  }

  /* ---------- loading ---------- */

  let started = false;

  function start() {
    if (started || typeof window === "undefined") return;
    started = true;

    void loadRest();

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

    platform.onBackground(() => void flushAll());
  }

  async function loadRest() {
    try {
      const rest = obj(JSON.parse((await storage.getItem(REST_KEY)) ?? "{}"));
      if (state.data.rest.endsAt) return; // a new rest was started meanwhile
      setData((d) => ({ ...d, rest: { endsAt: num(rest.endsAt), total: num(rest.total) ?? 0 } }));
    } catch {
      // ignore a corrupt rest entry
    }
  }

  async function load(user: { id: string; email?: string }) {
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
    const raw = await storage.getItem(LEGACY_KEY);
    if (!raw) return;
    let data: AppData;
    try {
      data = parseExport(raw);
    } catch {
      await storage.removeItem(LEGACY_KEY);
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
    await storage.removeItem(LEGACY_KEY);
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
  function flushAll() {
    [...pendingSaves.keys()].forEach((wid) => void saveWorkoutNow(wid));
    return Promise.all(chains.values()).then(() => undefined);
  }

  /* ---------- reading ---------- */

  function subscribe(cb: () => void) {
    start();
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  }

  function dismissError() {
    set({ error: null });
  }

  /** Saves anything pending, then loads the account again. */
  async function reload() {
    const { user } = state;
    if (!user) return;
    await flushAll();
    await load(user);
  }

  /* ---------- auth ---------- */

  async function signIn(email: string, password: string) {
    const { error } = await db().auth.signInWithPassword({ email, password });
    return error?.message ?? null;
  }

  async function signUp(email: string, password: string) {
    const { data, error } = await db().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: platform.emailRedirectTo?.() },
    });
    if (error) return { error: error.message, needsConfirmation: false };
    return { error: null, needsConfirmation: !data.session };
  }

  async function signOut() {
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

  function createWorkout(): Workout {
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

  function updateWorkout(id: string, fn: (w: Workout) => Workout) {
    setData((d) => ({
      ...d,
      workouts: d.workouts.map((w) => (w.id === id ? fn(w) : w)),
    }));
    saveWorkoutSoon(id);
  }

  function deleteWorkout(id: string) {
    clearTimeout(pendingSaves.get(id));
    pendingSaves.delete(id);
    setData((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) }));
    void queue(id, "delete the workout", () => db().from("workouts").delete().eq("id", id));
  }

  function startWorkoutTimer(id: string) {
    updateWorkout(id, (w) =>
      w.timer.startedAt ? w : { ...w, timer: { ...w.timer, startedAt: Date.now() } },
    );
  }

  function pauseWorkoutTimer(id: string) {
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

  function resetWorkoutTimer(id: string) {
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

  function setUnit(unit: Unit) {
    setData((d) => ({ ...d, unit }));
    saveSettings();
  }

  function setRestSeconds(restSeconds: number) {
    setData((d) => ({ ...d, restSeconds }));
    saveSettings();
  }

  /* ---------- rest timer (this device only) ---------- */

  function setRest(rest: RestState) {
    setData((d) => ({ ...d, rest }));
    // If storage is full or blocked, the timer still runs until the app closes.
    void (async () => storage.setItem(REST_KEY, JSON.stringify(rest)))().catch(() => {});
  }

  function startRest(seconds?: number) {
    platform.onRestStart?.();
    const total = seconds ?? state.data.restSeconds;
    setRest({ endsAt: Date.now() + total * 1000, total });
  }

  function adjustRest(deltaSeconds: number) {
    const { rest } = state.data;
    if (!rest.endsAt) return;
    setRest({
      endsAt: Math.max(Date.now(), rest.endsAt + deltaSeconds * 1000),
      total: Math.max(1, rest.total + deltaSeconds),
    });
  }

  function stopRest() {
    setRest({ endsAt: null, total: 0 });
  }

  /* ---------- classes: cart & bookings ---------- */

  function addToCart(session: ClassSession) {
    const user = userId();
    if (!user || state.data.cart.some((s) => s.id === session.id)) return;
    setData((d) => ({ ...d, cart: [...d.cart, session] }));
    void save("add the class to your cart", () =>
      db().from("cart_items").upsert(cartRow(session, user), { ignoreDuplicates: true }),
    );
  }

  function removeFromCart(sessionId: string) {
    setData((d) => ({ ...d, cart: d.cart.filter((s) => s.id !== sessionId) }));
    void save("remove the class from your cart", () =>
      db().from("cart_items").delete().eq("session_id", sessionId),
    );
  }

  /** Books every upcoming class in the cart and empties it. Returns the new bookings. */
  function checkoutCart(attendee: { name: string; email: string }): Booking[] {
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

  function cancelBooking(id: string) {
    setData((d) => ({ ...d, bookings: d.bookings.filter((b) => b.id !== id) }));
    void save("cancel the booking", () => db().from("bookings").delete().eq("id", id));
  }

  /* ---------- backup ---------- */

  function exportJSON() {
    const { workouts, unit, restSeconds, cart, bookings } = state.data;
    return JSON.stringify({ workouts, unit, restSeconds, cart, bookings }, null, 2);
  }

  /** Replaces all workouts in the account with the file's. Returns the workout count. */
  function importJSON(text: string) {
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

  return {
    subscribe,
    getState,
    dismissError,
    reload,
    flushAll,
    signIn,
    signUp,
    signOut,
    createWorkout,
    updateWorkout,
    deleteWorkout,
    startWorkoutTimer,
    pauseWorkoutTimer,
    resetWorkoutTimer,
    setUnit,
    setRestSeconds,
    startRest,
    adjustRest,
    stopRest,
    addToCart,
    removeFromCart,
    checkoutCart,
    cancelBooking,
    exportJSON,
    importJSON,
  };
}
