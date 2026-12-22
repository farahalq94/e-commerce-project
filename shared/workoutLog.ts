import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "./database.types";

/** The public workout_log table and its one-time photo per row. */

export type LogRow = Pick<
  Tables<"workout_log">,
  "id" | "workout_date" | "exercise" | "muscle_group" | "sets" | "reps" | "weight_kg" | "is_bodyweight" | "photo_url"
>;

const COLUMNS = "id, workout_date, exercise, muscle_group, sets, reps, weight_kg, is_bodyweight, photo_url";

/** All rows, oldest first, or null if they couldn't be loaded. */
export async function loadWorkoutLog(db: SupabaseClient<Database>): Promise<LogRow[] | null> {
  const { data, error } = await db.from("workout_log").select(COLUMNS).order("workout_date");
  return error ? null : data;
}

export type AttachResult = { ok: true; row: LogRow } | { ok: false; reason: string };

/** Saves a photo's link in a row. Allowed only while the row has no photo. */
export async function attachPhoto(
  db: SupabaseClient<Database>,
  rowId: number,
  url: string,
): Promise<AttachResult> {
  const { data, error } = await db
    .from("workout_log")
    .update({ photo_url: url })
    .eq("id", rowId)
    .is("photo_url", null)
    .select(COLUMNS)
    .maybeSingle();
  if (!error && data) return { ok: true, row: data };
  return {
    ok: false,
    reason: "Sorry, this row already has a photo, or the link couldn't be saved. Please reload and try again.",
  };
}

export const logDay = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

export const logDetails = (r: LogRow) =>
  `${logDay(r.workout_date)} · ${r.muscle_group} · ${r.sets} × ${r.reps}${
    r.is_bodyweight ? " · bodyweight" : ` @ ${Number(r.weight_kg)} kg`
  }`;
