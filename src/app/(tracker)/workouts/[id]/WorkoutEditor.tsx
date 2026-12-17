"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { RestControls, WorkoutTimer } from "@/components/Timers";
import { btn, field, NumberInput, Skeleton } from "@/components/ui";
import {
  DEFAULT_EXERCISES,
  exerciseKey,
  fmtNum,
  fmtSet,
  isLogged,
  previousSets,
  workoutSetCount,
  workoutVolume,
} from "@/lib/stats";
import {
  deleteWorkout,
  pauseWorkoutTimer,
  startRest,
  uid,
  updateWorkout,
  useAppData,
  useHydrated,
} from "@/lib/store";
import type { Unit, Workout, WorkoutExercise, WorkoutSet } from "@/lib/types";

export function WorkoutEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { workouts, unit } = useAppData();
  const hydrated = useHydrated();
  const [newExercise, setNewExercise] = useState("");

  const workout = workouts.find((w) => w.id === id);

  const suggestions = useMemo(() => {
    const names = new Map<string, string>();
    for (const w of workouts)
      for (const e of w.exercises)
        if (e.name.trim()) names.set(exerciseKey(e.name), e.name.trim());
    for (const n of DEFAULT_EXERCISES)
      if (!names.has(exerciseKey(n))) names.set(exerciseKey(n), n);
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  }, [workouts]);

  if (!hydrated) return <Skeleton />;
  if (!workout) {
    return (
      <div className="py-16 text-center">
        <p className="font-medium">Workout not found</p>
        <p className="mt-1 text-sm text-muted">
          It may have been deleted, or it belongs to another account.
        </p>
        <Link href="/" className={`${btn.secondary} mt-5`}>
          Back to workouts
        </Link>
      </div>
    );
  }

  const update = (fn: (w: Workout) => Workout) => updateWorkout(workout.id, fn);
  const updateExercise = (
    exId: string,
    fn: (e: WorkoutExercise) => WorkoutExercise,
  ) =>
    update((w) => ({
      ...w,
      exercises: w.exercises.map((e) => (e.id === exId ? fn(e) : e)),
    }));

  function addExercise(e: FormEvent) {
    e.preventDefault();
    const typed = newExercise.trim();
    if (!typed) return;
    const name =
      suggestions.find((n) => exerciseKey(n) === exerciseKey(typed)) ?? typed;
    update((w) => ({
      ...w,
      exercises: [
        ...w.exercises,
        { id: uid(), name, sets: [{ id: uid(), weight: null, reps: null, done: false }] },
      ],
    }));
    setNewExercise("");
  }

  function remove() {
    if (!confirm("Delete this workout? This can't be undone.")) return;
    deleteWorkout(workout!.id);
    router.push("/");
  }

  return (
    <div className="space-y-6">
      <Link href="/" className={`${btn.ghost} -ml-3`}>
        ← All workouts
      </Link>

      <section className="space-y-5">
        <p className="eyebrow text-accent">Session</p>
        <input
          value={workout.name}
          onChange={(e) => update((w) => ({ ...w, name: e.target.value }))}
          placeholder="Workout name"
          aria-label="Workout name"
          className="display -mx-2 -mt-3 w-[calc(100%+1rem)] rounded-2xl bg-transparent px-2 py-1 outline-none placeholder:text-muted/50 hover:bg-surface/60 focus:bg-surface"
        />
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={workout.date}
            onChange={(e) =>
              e.target.value && update((w) => ({ ...w, date: e.target.value }))
            }
            aria-label="Workout date"
            className={field}
          />
          <WorkoutTimer workout={workout} />
          <RestControls />
        </div>
        <dl className="grid grid-cols-3 gap-3">
          {[
            ["Exercises", String(workout.exercises.length)],
            ["Sets", String(workoutSetCount(workout))],
            [`Volume · ${unit}`, fmtNum(Math.round(workoutVolume(workout)))],
          ].map(([label, value]) => (
            <div key={label} className="card px-4 py-3">
              <dt className="eyebrow">{label}</dt>
              <dd className="metric mt-2 text-2xl">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-4">
        {workout.exercises.map((ex) => (
          <ExerciseCard
            key={ex.id}
            exercise={ex}
            unit={unit}
            previous={previousSets(workouts, workout, ex.name)}
            onChange={(fn) => updateExercise(ex.id, fn)}
            onSetDone={() => startRest()}
            onRemove={() => {
              if (
                ex.sets.some(isLogged) &&
                !confirm(`Remove ${ex.name} and its sets from this workout?`)
              )
                return;
              update((w) => ({
                ...w,
                exercises: w.exercises.filter((e) => e.id !== ex.id),
              }));
            }}
          />
        ))}

        <form
          onSubmit={addExercise}
          className="flex gap-2 rounded-[1.25rem] border border-dashed border-line bg-surface/50 p-3"
        >
          <input
            value={newExercise}
            onChange={(e) => setNewExercise(e.target.value)}
            list="exercise-suggestions"
            placeholder="Add an exercise, e.g. Bench Press"
            aria-label="Exercise name"
            className={`${field} min-w-0 flex-1`}
          />
          <datalist id="exercise-suggestions">
            {suggestions.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <button type="submit" className={btn.primary} disabled={!newExercise.trim()}>
            Add
          </button>
        </form>
      </section>

      <section>
        <label className="eyebrow" htmlFor="notes">
          Notes
        </label>
        <textarea
          id="notes"
          value={workout.notes}
          onChange={(e) => update((w) => ({ ...w, notes: e.target.value }))}
          rows={3}
          placeholder="How did it feel? Anything to remember next time?"
          className={`${field} mt-2 w-full resize-y`}
        />
      </section>

      <section className="flex items-center justify-between border-t border-line pt-6">
        <button type="button" onClick={remove} className={btn.danger}>
          Delete workout
        </button>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-muted sm:inline">Saved automatically</span>
          <button
            type="button"
            onClick={() => {
              pauseWorkoutTimer(workout.id);
              router.push("/");
            }}
            className={btn.primary}
          >
            Finish
          </button>
        </div>
      </section>
    </div>
  );
}

function ExerciseCard({
  exercise,
  unit,
  previous,
  onChange,
  onSetDone,
  onRemove,
}: {
  exercise: WorkoutExercise;
  unit: Unit;
  previous: WorkoutSet[] | null;
  onChange: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
  onSetDone: () => void;
  onRemove: () => void;
}) {
  const setField = (setId: string, key: "weight" | "reps", v: number | null) =>
    onChange((e) => ({
      ...e,
      sets: e.sets.map((s) => (s.id === setId ? { ...s, [key]: v } : s)),
    }));

  const addSet = () =>
    onChange((e) => {
      const last = e.sets.at(-1);
      return {
        ...e,
        sets: [
          ...e.sets,
          {
            id: uid(),
            weight: last?.weight ?? null,
            reps: last?.reps ?? null,
            done: false,
          },
        ],
      };
    });

  /** Ticks a set off (filling blanks from last time) and starts the rest timer. */
  const toggleDone = (set: WorkoutSet, prev: WorkoutSet | undefined) => {
    const done = !set.done;
    onChange((e) => ({
      ...e,
      sets: e.sets.map((s) =>
        s.id === set.id
          ? {
              ...s,
              done,
              weight: done ? (s.weight ?? prev?.weight ?? null) : s.weight,
              reps: done ? (s.reps ?? prev?.reps ?? null) : s.reps,
            }
          : s,
      ),
    }));
    if (done) onSetDone();
  };

  const removeSet = (setId: string) =>
    onChange((e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }));

  const cols =
    "grid grid-cols-[1.5rem_minmax(0,1fr)_4.25rem_3.5rem_2.25rem_1.75rem] items-center gap-1.5 sm:gap-2";

  return (
    <article className="card p-5">
      <div className="mb-3 flex items-center gap-2">
        <input
          value={exercise.name}
          onChange={(e) => onChange((ex) => ({ ...ex, name: e.target.value }))}
          aria-label="Exercise name"
          className="min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-0.5 text-[17px] font-semibold tracking-tight outline-none hover:bg-surface-2/60 focus:bg-surface-2"
        />
        <button
          type="button"
          onClick={onRemove}
          className={btn.ghost}
          aria-label={`Remove ${exercise.name}`}
        >
          Remove
        </button>
      </div>

      <div className={`${cols} px-0.5 pb-2 text-[10px] font-semibold tracking-[0.14em] text-muted uppercase`}>
        <span className="text-center">Set</span>
        <span>Previous</span>
        <span className="text-center">{unit}</span>
        <span className="text-center">Reps</span>
        <span className="text-center">Done</span>
        <span />
      </div>

      <ul className="space-y-1.5">
        {exercise.sets.map((s, i) => {
          const prev = previous?.[i];
          return (
            <li
              key={s.id}
              className={`${cols} -mx-1.5 rounded-xl px-1.5 py-1 transition ${s.done ? "bg-accent/10" : ""}`}
            >
              <span className="text-center text-sm font-medium text-muted tabular-nums">
                {i + 1}
              </span>
              <span className="truncate text-sm text-muted">
                {prev ? fmtSet(prev, unit) : "—"}
              </span>
              <NumberInput
                decimal
                value={s.weight}
                onValueChange={(v) => setField(s.id, "weight", v)}
                placeholder={prev?.weight != null ? fmtNum(prev.weight) : "0"}
                aria-label={`Set ${i + 1} weight (${unit})`}
              />
              <NumberInput
                value={s.reps}
                onValueChange={(v) => setField(s.id, "reps", v)}
                placeholder={prev?.reps != null ? String(prev.reps) : "0"}
                aria-label={`Set ${i + 1} reps`}
              />
              <button
                type="button"
                onClick={() => toggleDone(s, prev)}
                aria-pressed={s.done}
                aria-label={`Mark set ${i + 1} done`}
                className="grid h-9 place-items-center rounded-full border border-line text-muted transition hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-fg"
              >
                ✓
              </button>
              <button
                type="button"
                onClick={() => removeSet(s.id)}
                className={btn.ghost}
                aria-label={`Delete set ${i + 1}`}
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>

      <button type="button" onClick={addSet} className={`${btn.secondary} mt-3 w-full`}>
        ＋ Add set
      </button>
    </article>
  );
}
