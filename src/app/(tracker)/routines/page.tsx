"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btn, field, Skeleton } from "@/components/ui";
import { createWorkout, updateWorkout, useHydrated } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import {
  applyRoutineDay,
  DAYS_PER_WEEK,
  DEFAULT_REQUEST,
  EQUIPMENT,
  FOCUS_MAX,
  fmtRest,
  GOALS,
  LEVELS,
  NOTES_MAX,
  parseRoutine,
  requestRoutine,
  ROUTINE_KEY,
  SESSION_MINUTES,
  type Routine,
  type RoutineDay,
  type RoutineRequest,
} from "@shared/coach";

export default function RoutinesPage() {
  const hydrated = useHydrated();
  return (
    <div>
      <p className="eyebrow mb-3 text-accent">Personal coaching</p>
      <h1 className="display">
        AI <em>coach</em>
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
        Tell the coach what you want, and it writes a weekly routine for you. Then start any day as a
        workout.
      </p>
      {hydrated ? <Coach /> : <div className="mt-6"><Skeleton /></div>}
    </div>
  );
}

function Coach() {
  const router = useRouter();
  const [request, setRequest] = useState(DEFAULT_REQUEST);
  const change = (patch: Partial<RoutineRequest>) => setRequest((r) => ({ ...r, ...patch }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routine, setRoutine] = useState<Routine | null>(() =>
    parseRoutine(localStorage.getItem(ROUTINE_KEY)),
  );

  async function generate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await requestRoutine(createClient(), request);
    setBusy(false);
    if (!res.ok) return setError(res.reason);
    setRoutine(res.routine);
    localStorage.setItem(ROUTINE_KEY, JSON.stringify(res.routine));
  }

  function startDay(day: RoutineDay) {
    const w = createWorkout();
    updateWorkout(w.id, (cur) => applyRoutineDay(cur, day, routine?.title ?? ""));
    router.push(`/workouts/${w.id}`);
  }

  return (
    <>
      <form onSubmit={generate} className="mt-6 grid gap-4 card p-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="eyebrow">Goal</span>
          <select value={request.goal} onChange={(e) => change({ goal: e.target.value })} className={`${field} mt-1.5 w-full`}>
            {GOALS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Level</span>
          <select value={request.level} onChange={(e) => change({ level: e.target.value })} className={`${field} mt-1.5 w-full`}>
            {LEVELS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Days per week</span>
          <select value={request.days} onChange={(e) => change({ days: Number(e.target.value) })} className={`${field} mt-1.5 w-full`}>
            {DAYS_PER_WEEK.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Minutes per session</span>
          <select value={request.minutes} onChange={(e) => change({ minutes: Number(e.target.value) })} className={`${field} mt-1.5 w-full`}>
            {SESSION_MINUTES.map((n) => (
              <option key={n} value={n}>{n} min</option>
            ))}
          </select>
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="eyebrow">Equipment</span>
          <select value={request.equipment} onChange={(e) => change({ equipment: e.target.value })} className={`${field} mt-1.5 w-full`}>
            {EQUIPMENT.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="eyebrow">Focus (optional)</span>
          <input
            value={request.focus}
            onChange={(e) => change({ focus: e.target.value })}
            maxLength={FOCUS_MAX}
            placeholder="e.g. glutes and back"
            className={`${field} mt-1.5 w-full`}
          />
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="eyebrow">Anything the coach should know? (optional)</span>
          <textarea
            value={request.notes}
            onChange={(e) => change({ notes: e.target.value })}
            maxLength={NOTES_MAX}
            rows={2}
            placeholder="e.g. sore left knee, no jumping"
            className={`${field} mt-1.5 w-full resize-y`}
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
          <h2 className="font-display text-4xl leading-tight">{routine.title}</h2>
          <p className="mt-1 text-sm text-muted">{routine.summary}</p>

          <div className="mt-6 space-y-4">
            {routine.days.map((day, i) => (
              <article key={i} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold tracking-tight">{day.name}</h3>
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
                        <span className="ml-2 text-xs text-muted">rest {fmtRest(e.rest_seconds)}</span>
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
            <div className="mt-6 card-2/50 p-4">
              <h3 className="eyebrow">Tips</h3>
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
