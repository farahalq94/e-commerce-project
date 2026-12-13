"use client";

import { useSyncExternalStore } from "react";
import { todayISO } from "./stats";
import type {
  AppData,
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
const EMPTY: AppData = { workouts: [], unit: "kg" };

const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined;
let cache: AppData = EMPTY;

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const str = (v: unknown, fallback = "") =>
  typeof v === "string" ? v : fallback;
const arr = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];

function normalizeSet(s: Record<string, unknown>): WorkoutSet {
  return { id: str(s.id) || uid(), weight: num(s.weight), reps: num(s.reps) };
}

function normalizeExercise(e: Record<string, unknown>): WorkoutExercise {
  return {
    id: str(e.id) || uid(),
    name: str(e.name),
    sets: arr(e.sets).map(normalizeSet),
  };
}

function normalizeWorkout(w: Record<string, unknown>): Workout {
  const date = str(w.date);
  return {
    id: str(w.id) || uid(),
    name: str(w.name, "Workout"),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO(),
    notes: str(w.notes),
    createdAt: typeof w.createdAt === "number" ? w.createdAt : 0,
    exercises: arr(w.exercises).map(normalizeExercise),
  };
}

function parse(raw: string | null): AppData {
  if (!raw) return EMPTY;
  try {
    const d = JSON.parse(raw);
    return {
      workouts: arr(d?.workouts).map(normalizeWorkout),
      unit: d?.unit === "lb" ? "lb" : "kg",
    };
  } catch {
    return EMPTY;
  }
}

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

/* ---------- actions ---------- */

function defaultName() {
  const h = new Date().getHours();
  if (h < 12) return "Morning workout";
  if (h < 17) return "Afternoon workout";
  return "Evening workout";
}

export function createWorkout(): Workout {
  const workout: Workout = {
    id: uid(),
    name: defaultName(),
    date: todayISO(),
    notes: "",
    createdAt: Date.now(),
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

export function setUnit(unit: Unit) {
  setData((d) => ({ ...d, unit }));
}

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
