import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { uid } from "./id";
import type { Workout } from "./types";

/** The AI coach. These choices must match the workout-routine Edge Function. */
export const GOALS = [
  ["build_muscle", "Build muscle"],
  ["get_stronger", "Get stronger"],
  ["lose_fat", "Lose fat"],
  ["endurance", "Endurance"],
  ["general_fitness", "General fitness"],
] as const;
export const LEVELS = [
  ["beginner", "Beginner"],
  ["intermediate", "Intermediate"],
  ["advanced", "Advanced"],
] as const;
export const EQUIPMENT = [
  ["full_gym", "Full gym"],
  ["home_gym", "Home gym (dumbbells, bench, pull-up bar)"],
  ["dumbbells_only", "Dumbbells only"],
  ["bodyweight_only", "Bodyweight only"],
] as const;
export const DAYS_PER_WEEK = [1, 2, 3, 4, 5, 6, 7];
export const SESSION_MINUTES = [20, 30, 45, 60, 75, 90];
export const FOCUS_MAX = 100;
export const NOTES_MAX = 300;

export interface RoutineRequest {
  goal: string;
  level: string;
  days: number;
  minutes: number;
  equipment: string;
  focus: string;
  notes: string;
}

export const DEFAULT_REQUEST: RoutineRequest = {
  goal: "build_muscle",
  level: "beginner",
  days: 3,
  minutes: 45,
  equipment: "full_gym",
  focus: "",
  notes: "",
};

export interface RoutineExercise {
  name: string;
  sets: number;
  reps: string;
  rest_seconds: number;
  notes: string;
}
export interface RoutineDay {
  name: string;
  focus: string;
  warmup: string;
  exercises: RoutineExercise[];
  cooldown: string;
}
export interface Routine {
  title: string;
  summary: string;
  days: RoutineDay[];
  tips: string[];
}

/** Where each device keeps the last routine. */
export const ROUTINE_KEY = "gym-tracker:routine";

export function parseRoutine(raw: string | null): Routine | null {
  try {
    const r = JSON.parse(raw ?? "null");
    return r && Array.isArray(r.days) && Array.isArray(r.tips) ? r : null;
  } catch {
    return null;
  }
}

export const fmtRest = (s: number) =>
  s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min` : `${s} s`;

export type RoutineResult = { ok: true; routine: Routine } | { ok: false; reason: string };

export async function requestRoutine(
  db: SupabaseClient<Database>,
  r: RoutineRequest,
): Promise<RoutineResult> {
  const { data, error } = await db.functions.invoke<{ routine: Routine }>("workout-routine", {
    body: {
      goal: r.goal,
      level: r.level,
      days_per_week: r.days,
      minutes_per_session: r.minutes,
      equipment: r.equipment,
      focus: r.focus.trim(),
      notes: r.notes.trim(),
    },
  });
  if (!error && data?.routine) return { ok: true, routine: data.routine };

  let reason = "Sorry, the AI coach couldn't write a routine just now. Please try again in a moment.";
  try {
    const body = await (error as { context?: Response } | null)?.context?.json();
    if (typeof body?.error === "string") reason = body.error;
  } catch {
    // no readable reason: keep the general message
  }
  return { ok: false, reason };
}

/** Fills a workout with one day of a routine: exercises with empty sets, the plan in the notes. */
export function applyRoutineDay(w: Workout, day: RoutineDay, routineTitle: string): Workout {
  const plan = day.exercises
    .map(
      (e) =>
        `${e.name}: ${e.sets} × ${e.reps}, rest ${fmtRest(e.rest_seconds)}${e.notes ? ` (${e.notes})` : ""}`,
    )
    .join("\n");
  return {
    ...w,
    name: day.name,
    notes: `From AI routine "${routineTitle}"\nWarm-up: ${day.warmup}\n${plan}\nCool-down: ${day.cooldown}`,
    exercises: day.exercises.map((e) => ({
      id: uid(),
      name: e.name,
      sets: Array.from({ length: e.sets }, () => ({ id: uid(), weight: null, reps: null, done: false })),
    })),
  };
}
