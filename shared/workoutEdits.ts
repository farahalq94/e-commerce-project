import { uid } from "./id";
import { DEFAULT_EXERCISES, exerciseKey } from "./stats";
import type { Workout, WorkoutExercise, WorkoutSet } from "./types";

/** Pure edits to a workout. Pass the result to updateWorkout. */

export function editExercise(
  w: Workout,
  exerciseId: string,
  fn: (e: WorkoutExercise) => WorkoutExercise,
): Workout {
  return { ...w, exercises: w.exercises.map((e) => (e.id === exerciseId ? fn(e) : e)) };
}

export function addExercise(w: Workout, name: string): Workout {
  const sets = [{ id: uid(), weight: null, reps: null, done: false }];
  return { ...w, exercises: [...w.exercises, { id: uid(), name, sets }] };
}

export function removeExercise(w: Workout, exerciseId: string): Workout {
  return { ...w, exercises: w.exercises.filter((e) => e.id !== exerciseId) };
}

export function setSetValue(
  e: WorkoutExercise,
  setId: string,
  key: "weight" | "reps",
  value: number | null,
): WorkoutExercise {
  return { ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, [key]: value } : s)) };
}

/** Adds a set that starts from the last one's weight and reps. */
export function addSet(e: WorkoutExercise): WorkoutExercise {
  const last = e.sets[e.sets.length - 1];
  const next = { id: uid(), weight: last?.weight ?? null, reps: last?.reps ?? null, done: false };
  return { ...e, sets: [...e.sets, next] };
}

export function removeSet(e: WorkoutExercise, setId: string): WorkoutExercise {
  return { ...e, sets: e.sets.filter((s) => s.id !== setId) };
}

/** Ticks a set on or off. Ticking it fills blanks from last time. */
export function setSetDone(
  e: WorkoutExercise,
  setId: string,
  done: boolean,
  prev: WorkoutSet | undefined,
): WorkoutExercise {
  return {
    ...e,
    sets: e.sets.map((s) =>
      s.id === setId
        ? {
            ...s,
            done,
            weight: done ? (s.weight ?? prev?.weight ?? null) : s.weight,
            reps: done ? (s.reps ?? prev?.reps ?? null) : s.reps,
          }
        : s,
    ),
  };
}

/** Names to suggest: the user's own spelling first, then the built-in list. */
export function exerciseSuggestions(workouts: Workout[]): string[] {
  const names = new Map<string, string>();
  for (const w of workouts)
    for (const e of w.exercises) if (e.name.trim()) names.set(exerciseKey(e.name), e.name.trim());
  for (const n of DEFAULT_EXERCISES) if (!names.has(exerciseKey(n))) names.set(exerciseKey(n), n);
  return [...names.values()].sort((a, b) => a.localeCompare(b));
}

/** The known spelling of a typed name, or the typed name itself. */
export const matchExercise = (suggestions: string[], typed: string) =>
  suggestions.find((n) => exerciseKey(n) === exerciseKey(typed)) ?? typed.trim();
