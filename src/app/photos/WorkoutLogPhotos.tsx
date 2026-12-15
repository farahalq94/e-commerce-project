"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Skeleton } from "@/components/ui";
import { canPreview, PHOTO_ACCEPT, PHOTO_HINT, uploadPhoto } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";

type Row = Pick<
  Tables<"workout_log">,
  "id" | "workout_date" | "exercise" | "muscle_group" | "sets" | "reps" | "weight_kg" | "is_bodyweight" | "photo_url"
>;
type RowState = { busy?: boolean; error?: string };

const COLUMNS = "id, workout_date, exercise, muscle_group, sets, reps, weight_kg, is_bodyweight, photo_url";

const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

/** The workout_log table, with an upload field on each row that has no photo yet. */
export function WorkoutLogPhotos() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [state, setState] = useState<Record<number, RowState>>({});

  useEffect(() => {
    let live = true;
    createClient()
      .from("workout_log")
      .select(COLUMNS)
      .order("workout_date")
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setLoadError(true);
        else setRows(data);
      });
    return () => {
      live = false;
    };
  }, []);

  const setRow = (id: number, s: RowState) => setState((all) => ({ ...all, [id]: s }));

  async function attach(row: Row, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setRow(row.id, { busy: true });

    // 1. The file goes to the bucket.
    const upload = await uploadPhoto(file);
    if (!upload.ok) return setRow(row.id, { error: upload.reason });

    // 2. Its link is saved in the row (allowed only while the row has no photo).
    const { data, error } = await createClient()
      .from("workout_log")
      .update({ photo_url: upload.url })
      .eq("id", row.id)
      .is("photo_url", null)
      .select(COLUMNS)
      .maybeSingle();
    if (error || !data) {
      return setRow(row.id, {
        error: "Sorry, this row already has a photo, or the link couldn't be saved. Please reload and try again.",
      });
    }

    // 3. The picture shows.
    setRows((rs) => rs?.map((r) => (r.id === row.id ? data : r)) ?? rs);
    setRow(row.id, {});
  }

  return (
    <section className="mt-12">
      <h2 className="text-lg font-semibold tracking-tight">Workout log</h2>
      <p className="mt-1 text-sm text-muted">
        Add one photo to each exercise. Once added, a photo stays: it can&apos;t be changed or removed here.
      </p>

      {loadError ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          Sorry, the workout log couldn&apos;t be loaded. Please reload the page.
        </p>
      ) : rows === null ? (
        <div className="mt-4">
          <Skeleton />
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted">The workout log is empty.</p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {rows.map((r) => {
            const s = state[r.id] ?? {};
            const inputId = `log-photo-${r.id}`;
            return (
              <li key={r.id} className="overflow-hidden rounded-xl border border-line bg-surface">
                {r.photo_url ? (
                  canPreview(r.photo_url) ? (
                    <a href={r.photo_url} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- user uploads from Supabase */}
                      <img
                        src={r.photo_url}
                        alt={`${r.exercise} on ${day(r.workout_date)}`}
                        className="aspect-[4/3] w-full bg-surface-2 object-cover"
                      />
                    </a>
                  ) : (
                    <a
                      href={r.photo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="grid aspect-[4/3] place-items-center bg-surface-2 text-sm font-medium text-accent"
                    >
                      Open photo (HEIC)
                    </a>
                  )
                ) : (
                  <label
                    htmlFor={inputId}
                    className={`grid aspect-[4/3] cursor-pointer place-items-center border-b border-dashed border-line bg-surface-2/50 p-4 text-center transition hover:bg-surface-2 ${
                      s.busy ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    <span>
                      <span className="block text-sm font-medium text-accent">
                        {s.busy ? "Adding photo…" : "Add a photo"}
                      </span>
                      <span className="mt-1 block text-xs text-muted">{PHOTO_HINT}</span>
                    </span>
                    <input
                      id={inputId}
                      type="file"
                      accept={PHOTO_ACCEPT}
                      disabled={s.busy}
                      aria-label={`Add a photo for ${r.exercise} on ${day(r.workout_date)}`}
                      onChange={(e) => void attach(r, e)}
                      className="sr-only"
                    />
                  </label>
                )}
                <div className="p-3">
                  <p className="text-sm font-medium">{r.exercise}</p>
                  <p className="text-xs text-muted">
                    {day(r.workout_date)} · {r.muscle_group} · {r.sets} × {r.reps}
                    {r.is_bodyweight ? " · bodyweight" : ` @ ${Number(r.weight_kg)} kg`}
                  </p>
                  {s.error && (
                    <p role="alert" className="mt-2 text-xs text-danger">
                      {s.error}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
