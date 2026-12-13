import type { Unit, Workout, WorkoutSet, WorkoutTimer } from "./types";

export const timerElapsed = (t: WorkoutTimer, now: number) =>
  t.elapsedMs + (t.startedAt ? Math.max(0, now - t.startedAt) : 0);

/** 75_000 → "1:15", 3_725_000 → "1:02:05" */
export function fmtDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export const DEFAULT_EXERCISES = [
  "Bench Press",
  "Incline Dumbbell Press",
  "Overhead Press",
  "Squat",
  "Front Squat",
  "Deadlift",
  "Romanian Deadlift",
  "Leg Press",
  "Lunge",
  "Pull-up",
  "Chin-up",
  "Barbell Row",
  "Lat Pulldown",
  "Seated Cable Row",
  "Dip",
  "Push-up",
  "Bicep Curl",
  "Hammer Curl",
  "Tricep Pushdown",
  "Skull Crusher",
  "Lateral Raise",
  "Face Pull",
  "Hip Thrust",
  "Leg Curl",
  "Leg Extension",
  "Calf Raise",
  "Plank",
];

export const isLogged = (s: WorkoutSet) => s.reps != null && s.reps > 0;

export const exerciseKey = (name: string) => name.trim().toLowerCase();

export function setVolume(s: WorkoutSet) {
  return isLogged(s) ? (s.weight ?? 0) * (s.reps ?? 0) : 0;
}

export function workoutVolume(w: Workout) {
  return w.exercises.reduce(
    (sum, e) => sum + e.sets.reduce((s, set) => s + setVolume(set), 0),
    0,
  );
}

export function workoutSetCount(w: Workout) {
  return w.exercises.reduce((n, e) => n + e.sets.filter(isLogged).length, 0);
}

/** Estimated one-rep max (Epley formula). */
export function e1rm(weight: number, reps: number) {
  if (weight <= 0 || reps <= 0) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

export function sortWorkouts(workouts: Workout[]) {
  return [...workouts].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
  );
}

function isBefore(a: Workout, b: Workout) {
  return a.date < b.date || (a.date === b.date && a.createdAt < b.createdAt);
}

function betterSet(a: WorkoutSet | null, b: WorkoutSet) {
  if (!a) return b;
  const aw = a.weight ?? 0;
  const bw = b.weight ?? 0;
  if (bw !== aw) return bw > aw ? b : a;
  return (b.reps ?? 0) > (a.reps ?? 0) ? b : a;
}

/** Logged sets from the most recent earlier workout containing this exercise. */
export function previousSets(
  workouts: Workout[],
  current: Workout,
  name: string,
): WorkoutSet[] | null {
  const key = exerciseKey(name);
  for (const w of sortWorkouts(workouts)) {
    if (w.id === current.id || !isBefore(w, current)) continue;
    const ex = w.exercises.find((e) => exerciseKey(e.name) === key);
    const sets = ex?.sets.filter(isLogged) ?? [];
    if (sets.length) return sets;
  }
  return null;
}

export interface ExerciseSession {
  workoutId: string;
  date: string;
  sets: WorkoutSet[];
  best: WorkoutSet;
  bestE1rm: number;
  volume: number;
}

export interface ExerciseSummary {
  key: string;
  name: string;
  /** Newest first */
  sessions: ExerciseSession[];
  bestSet: WorkoutSet;
  bestE1rm: number;
}

export function summarizeExercises(workouts: Workout[]): ExerciseSummary[] {
  const map = new Map<string, ExerciseSummary>();
  for (const w of sortWorkouts(workouts)) {
    for (const ex of w.exercises) {
      const sets = ex.sets.filter(isLogged);
      if (!sets.length) continue;
      let best: WorkoutSet | null = null;
      let bestE1rm = 0;
      let volume = 0;
      for (const s of sets) {
        best = betterSet(best, s);
        bestE1rm = Math.max(bestE1rm, e1rm(s.weight ?? 0, s.reps ?? 0));
        volume += setVolume(s);
      }
      const session: ExerciseSession = {
        workoutId: w.id,
        date: w.date,
        sets,
        best: best!,
        bestE1rm,
        volume,
      };
      const key = exerciseKey(ex.name);
      const existing = map.get(key);
      if (existing) {
        existing.sessions.push(session);
        existing.bestSet = betterSet(existing.bestSet, session.best);
        existing.bestE1rm = Math.max(existing.bestE1rm, bestE1rm);
      } else {
        map.set(key, {
          key,
          name: ex.name.trim(),
          sessions: [session],
          bestSet: session.best,
          bestE1rm,
        });
      }
    }
  }
  return [...map.values()];
}

/* ---------- dates & formatting ---------- */

export function toISO(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export const todayISO = () => toISO(new Date());

export function daysAgoISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISO(d);
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const nf = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
export const fmtNum = (n: number) => nf.format(n);

export function fmtSet(s: WorkoutSet, unit: Unit) {
  if (s.weight && s.weight > 0) return `${fmtNum(s.weight)} ${unit} × ${s.reps}`;
  return `${s.reps} reps`;
}
