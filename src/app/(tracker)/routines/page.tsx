"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btn, field, Skeleton } from "@/components/ui";
import { createWorkout, uid, updateWorkout, useHydrated } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";

/** Must match the workout-routine Edge Function. */
const GOALS = [
  ["build_muscle", "Build muscle"],
  ["get_stronger", "Get stronger"],
  ["lose_fat", "Lose fat"],
  ["endurance", "Endurance"],
  ["general_fitness", "General fitness"],
] as const;
const LEVELS = [
  ["beginner", "Beginner"],
  ["intermediate", "Intermediate"],
  ["advanced", "Advanced"],
] as const;
const EQUIPMENT = [
  ["full_gym", "Full gym"],
  ["home_gym", "Home gym (dumbbells, bench, pull-up bar)"],
  ["dumbbells_only", "Dumbbells only"],
  ["bodyweight_only", "Bodyweight only"],
] as const;

type Exercise = { name: string; sets: number; reps: string; rest_seconds: number; notes: string };
type Day = { name: string; focus: string; warmup: string; exercises: Exercise[]; cooldown: string };
type Routine = { title: string; summary: string; days: Day[]; tips: string[] };

const SAVED = "gym-tracker:routine";

function loadSaved(): Routine | null {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? "null");
  } catch {
    return null;
  }
}

const rest = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min` : `${s} s`);

export default function RoutinesPage() {
  const hydrated = useHydrated();
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">AI coach</h1>
      <p className="mt-1 text-sm text-muted">
        Tell the coach what you want, and it writes a weekly routine for you. Then start any day as a
        workout.
      </p>
      {hydrated ? <Coach /> : <div className="mt-6"><Skeleton /></div>}
    </div>
  );
}

function Coach() {
  const router = useRouter();
  const [goal, setGoal] = useState("build_muscle");
  const [level, setLevel] = useState("beginner");
  const [days, setDays] = useState(3);
  const [minutes, setMinutes] = useState(45);
  const [equipment, setEquipment] = useState("full_gym");
  const [focus, setFocus] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routine, setRoutine] = useState<Routine | null>(loadSaved);

  async function generate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await createClient().functions.invoke<{ routine: Routine }>("workout-routine", {
      body: {
        goal,
        level,
        days_per_week: days,
        minutes_per_session: minutes,
        equipment,
        focus: focus.trim(),
        notes: notes.trim(),
      },
    });
    setBusy(false);
    if (error || !data?.routine) {
      let message = "Sorry, the AI coach couldn't write a routine just now. Please try again in a moment.";
      try {
        const body = await (error as { context?: Response })?.context?.json();
        if (typeof body?.error === "string") message = body.error;
      } catch {}
      setError(message);
      return;
    }
    setRoutine(data.routine);
    localStorage.setItem(SAVED, JSON.stringify(data.routine));
  }

  function startDay(day: Day) {
    const w = createWorkout();
    const plan = day.exercises
      .map((e) => `${e.name}: ${e.sets} × ${e.reps}, rest ${rest(e.rest_seconds)}${e.notes ? ` (${e.notes})` : ""}`)
      .join("\n");
    updateWorkout(w.id, (cur) => ({
      ...cur,
      name: day.name,
      notes: `From AI routine "${routine?.title ?? ""}"\nWarm-up: ${day.warmup}\n${plan}\nCool-down: ${day.cooldown}`,
      exercises: day.exercises.map((e) => ({
        id: uid(),
        name: e.name,
        sets: Array.from({ length: e.sets }, () => ({ id: uid(), weight: null, reps: null, done: false })),
      })),
    }));
    router.push(`/workouts/${w.id}`);
  }

  return (
    <>
      <form onSubmit={generate} className="mt-6 grid gap-4 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-muted">Goal</span>
          <select value={goal} onChange={(e) => setGoal(e.target.value)} className={`${field} mt-1 w-full`}>
            {GOALS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-muted">Level</span>
          <select value={level} onChange={(e) => setLevel(e.target.value)} className={`${field} mt-1 w-full`}>
            {LEVELS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-muted">Days per week</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={`${field} mt-1 w-full`}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-muted">Minutes per session</span>
          <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={`${field} mt-1 w-full`}>
            {[20, 30, 45, 60, 75, 90].map((n) => (
              <option key={n} value={n}>{n} min</option>
            ))}
          </select>
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="text-muted">Equipment</span>
          <select value={equipment} onChange={(e) => setEquipment(e.target.value)} className={`${field} mt-1 w-full`}>
            {EQUIPMENT.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="text-muted">Focus (optional)</span>
          <input
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            maxLength={100}
            placeholder="e.g. glutes and back"
            className={`${field} mt-1 w-full`}
          />
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="text-muted">Anything the coach should know? (optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder="e.g. sore left knee, no jumping"
            className={`${field} mt-1 w-full resize-y`}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger sm:col-span-2">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={busy} className={btn.primary}>
            {busy ? "Writing your routine…" : routine ? "Make a new routine" : "Make my routine"}
          </button>
          {busy && <span className="text-xs text-muted">This usually takes 10–30 seconds.</span>}
        </div>
      </form>

      {routine && (
        <section className="mt-8" aria-live="polite">
          <h2 className="text-xl font-semibold tracking-tight">{routine.title}</h2>
          <p className="mt-1 text-sm text-muted">{routine.summary}</p>

          <div className="mt-6 space-y-4">
            {routine.days.map((day, i) => (
              <article key={i} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{day.name}</h3>
                    {day.focus && <p className="text-xs text-muted">{day.focus}</p>}
                  </div>
                  <button type="button" onClick={() => startDay(day)} className={btn.secondary}>
                    Start this workout
                  </button>
                </div>
                {day.warmup && (
                  <p className="mt-3 text-xs text-muted">
                    <span className="font-medium text-foreground">Warm-up:</span> {day.warmup}
                  </p>
                )}
                <ol className="mt-3 divide-y divide-line">
                  {day.exercises.map((e, j) => (
                    <li key={j} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{e.name}</p>
                        {e.notes && <p className="text-xs text-muted">{e.notes}</p>}
                      </div>
                      <p className="shrink-0 text-sm tabular-nums">
                        {e.sets} × {e.reps}
                        <span className="ml-2 text-xs text-muted">rest {rest(e.rest_seconds)}</span>
                      </p>
                    </li>
                  ))}
                </ol>
                {day.cooldown && (
                  <p className="mt-2 text-xs text-muted">
                    <span className="font-medium text-foreground">Cool-down:</span> {day.cooldown}
                  </p>
                )}
              </article>
            ))}
          </div>

          {routine.tips.length > 0 && (
            <div className="mt-6 rounded-xl border border-line bg-surface-2/50 p-4">
              <h3 className="text-sm font-semibold">Tips</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {routine.tips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-4 text-xs text-muted">
            Written by AI. It isn&apos;t medical advice: stop if something hurts, and check with a
            professional if you have an injury.
          </p>
        </section>
      )}
    </>
  );
}
