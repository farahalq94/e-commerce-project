"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, type ChangeEvent } from "react";
import { Duration } from "@/components/Timers";
import { RoleBadge } from "@/components/RoleBadge";
import { btn, Skeleton } from "@/components/ui";
import { UnitToggle } from "@/components/UnitToggle";
import {
  daysAgoISO,
  fmtNum,
  formatDate,
  sortWorkouts,
  todayISO,
  workoutSetCount,
  workoutVolume,
} from "@/lib/stats";
import {
  createWorkout,
  exportJSON,
  importJSON,
  signOut,
  useAppData,
  useAuth,
  useHydrated,
} from "@/lib/store";

export default function Home() {
  const router = useRouter();
  const { workouts, unit } = useAppData();
  const { user } = useAuth();
  const hydrated = useHydrated();
  const fileRef = useRef<HTMLInputElement>(null);

  const sorted = useMemo(() => sortWorkouts(workouts), [workouts]);
  const stats = useMemo(() => {
    const weekStart = hydrated ? daysAgoISO(6) : "";
    return {
      total: workouts.length,
      week: workouts.filter((w) => w.date >= weekStart).length,
      volume: workouts.reduce((n, w) => n + workoutVolume(w), 0),
      sets: workouts.reduce((n, w) => n + workoutSetCount(w), 0),
    };
  }, [workouts, hydrated]);

  function start() {
    const w = createWorkout();
    router.push(`/workouts/${w.id}`);
  }

  function doExport() {
    const blob = new Blob([exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gym-tracker-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (
      workouts.length &&
      !confirm("Replace all workouts in your account with the imported file?")
    )
      return;
    try {
      const n = importJSON(await file.text());
      alert(`Imported ${n} workout${n === 1 ? "" : "s"}.`);
    } catch {
      alert("That file isn't a valid Gym Tracker export.");
    }
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your workouts</h1>
          <p className="mt-1 text-sm text-muted">
            Log exercises, sets, reps and weight. Track your progress over time.
          </p>
        </div>
        <button type="button" onClick={start} className={btn.primary}>
          <span aria-hidden>＋</span> Start workout
        </button>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Workouts" value={fmtNum(stats.total)} />
        <Stat label="Last 7 days" value={fmtNum(stats.week)} />
        <Stat label="Sets logged" value={fmtNum(stats.sets)} />
        <Stat label={`Volume (${unit})`} value={fmtNum(Math.round(stats.volume))} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted">History</h2>
        {!hydrated ? (
          <Skeleton />
        ) : sorted.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
            <p className="font-medium">No workouts yet</p>
            <p className="mt-1 text-sm text-muted">
              Start your first workout to begin logging sets.
            </p>
            <button type="button" onClick={start} className={`${btn.primary} mt-5`}>
              Start workout
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {sorted.map((w) => (
              <li key={w.id}>
                <Link
                  href={`/workouts/${w.id}`}
                  className="block rounded-xl border border-line bg-surface p-4 transition hover:border-accent/60"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="truncate font-medium">
                      {w.name.trim() || "Untitled workout"}
                    </h3>
                    <span className="shrink-0 text-sm text-muted">
                      {formatDate(w.date)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-muted">
                    {w.exercises
                      .map((e) => e.name)
                      .filter(Boolean)
                      .join(" · ") || "No exercises yet"}
                  </p>
                  <div className="mt-3 flex gap-4 text-xs text-muted">
                    <span>{w.exercises.length} exercises</span>
                    <span>{workoutSetCount(w)} sets</span>
                    <span>
                      {fmtNum(Math.round(workoutVolume(w)))} {unit}
                    </span>
                    {(w.timer.elapsedMs > 0 || w.timer.startedAt) && (
                      <span className="tabular-nums">
                        ⏱ <Duration timer={w.timer} />
                        {w.timer.startedAt && " · in progress"}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-sm">
        <p className="min-w-0 text-muted">
          Signed in as <span className="text-foreground">{user?.email}</span>{" "}
          <RoleBadge />. Your data syncs to your account.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <UnitToggle />
          <button type="button" onClick={doExport} className={btn.secondary}>
            Export
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={btn.secondary}
          >
            Import
          </button>
          <button type="button" onClick={() => void signOut()} className={btn.ghost}>
            Sign out
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={onImport}
            hidden
          />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  );
}
