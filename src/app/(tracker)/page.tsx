"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, type ChangeEvent } from "react";
import { Duration } from "@/components/Timers";
import { RoleBadge } from "@/components/RoleBadge";
import { btn, PageHeader, Skeleton } from "@/components/ui";
import { UnitToggle } from "@/components/UnitToggle";
import {
  daysAgoISO,
  fmtNum,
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

  // Sets per day over the last 7 days, oldest first.
  const days = useMemo(() => {
    if (!hydrated) return [];
    return [6, 5, 4, 3, 2, 1, 0].map((ago) => {
      const iso = daysAgoISO(ago);
      const sets = workouts
        .filter((w) => w.date === iso)
        .reduce((n, w) => n + workoutSetCount(w), 0);
      const label = new Date(`${iso}T00:00`).toLocaleDateString(undefined, { weekday: "narrow" });
      return { iso, sets, label, today: ago === 0 };
    });
  }, [workouts, hydrated]);
  const maxSets = Math.max(1, ...days.map((d) => d.sets));
  const greeting = !hydrated
    ? "Welcome"
    : new Date().getHours() < 12
      ? "Good morning"
      : new Date().getHours() < 18
        ? "Good afternoon"
        : "Good evening";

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
    <div className="space-y-10">
      <PageHeader
        eyebrow={greeting}
        title={
          <>
            Your <em>training</em>
          </>
        }
        description="Every set, rep and kilo, kept beautifully. Track your progress over time."
      >
        <button type="button" onClick={start} className={btn.primary}>
          <span aria-hidden className="text-base leading-none">＋</span> Start workout
        </button>
      </PageHeader>

      <section className="spotlight grid gap-8 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
        <div className="flex items-center gap-5">
          <GoalRing value={stats.week} goal={WEEKLY_GOAL} />
          <div>
            <p className="eyebrow !text-current opacity-60">This week</p>
            <p className="metric mt-2 text-5xl">
              {fmtNum(stats.week)}
              <span className="ml-1.5 text-xl font-medium opacity-50">/ {WEEKLY_GOAL}</span>
            </p>
            <p className="mt-1.5 text-sm opacity-70">
              {stats.week >= WEEKLY_GOAL
                ? "Weekly goal reached. Beautiful work."
                : `${WEEKLY_GOAL - stats.week} more ${WEEKLY_GOAL - stats.week === 1 ? "session" : "sessions"} to your goal`}
            </p>
          </div>
        </div>
        <div aria-label="Sets per day, last 7 days" role="img" className="sm:pl-8 sm:border-l sm:border-current/15">
          <p className="eyebrow mb-3 !text-current opacity-60">Sets · last 7 days</p>
          <div className="flex items-end gap-2">
            {(days.length ? days : Array.from({ length: 7 }, () => null)).map((d, i) => (
              <div key={d?.iso ?? i} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-20 w-full items-end">
                  <div
                    className={`mx-auto w-full max-w-7 rounded-full transition-[height] duration-500 ${
                      d && d.sets > 0 ? "bg-accent" : "bg-current opacity-15"
                    }`}
                    style={{ height: d && d.sets > 0 ? `${Math.max(14, (d.sets / maxSets) * 100)}%` : "6px" }}
                    title={d ? `${d.sets} sets` : undefined}
                  />
                </div>
                <span className={`text-[11px] ${d?.today ? "font-semibold" : "opacity-55"}`}>{d?.label ?? " "}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Workouts" value={fmtNum(stats.total)} />
        <Stat label="Last 7 days" value={fmtNum(stats.week)} />
        <Stat label="Sets logged" value={fmtNum(stats.sets)} />
        <Stat label="Volume" unit={unit} value={fmtNum(Math.round(stats.volume))} />
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Activity</h2>
          {sorted.length > 0 && <span className="eyebrow">{sorted.length} logged</span>}
        </div>
        {!hydrated ? (
          <Skeleton />
        ) : sorted.length === 0 ? (
          <div className="empty-state">
            <p className="font-display text-3xl">Your first session awaits</p>
            <p className="mt-1 text-sm text-muted">
              Start your first workout to begin logging sets.
            </p>
            <button type="button" onClick={start} className={`${btn.primary} mt-5`}>
              Start workout
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {sorted.map((w) => {
              const d = new Date(`${w.date}T00:00`);
              const live = Boolean(w.timer.startedAt);
              return (
                <li key={w.id}>
                  <Link
                    href={`/workouts/${w.id}`}
                    className="card card-link flex items-center gap-4 p-4 sm:gap-5 sm:p-5"
                  >
                    <div className="grid w-14 shrink-0 place-items-center rounded-2xl bg-surface-2 py-2 text-center">
                      <span className="eyebrow !text-[10px]">
                        {d.toLocaleDateString(undefined, { month: "short" })}
                      </span>
                      <span className="metric text-2xl">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-[15px] font-semibold">
                          {w.name.trim() || "Untitled workout"}
                        </h3>
                        {live && (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent/12 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-accent uppercase">
                            <span className="size-1.5 animate-pulse rounded-full bg-accent" />
                            Live
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-sm text-muted">
                        {w.exercises
                          .map((e) => e.name)
                          .filter(Boolean)
                          .join(" · ") || "No exercises yet"}
                      </p>
                      <dl className="mt-3 flex gap-6">
                        <Metric label="Exercises" value={String(w.exercises.length)} />
                        <Metric label="Sets" value={String(workoutSetCount(w))} />
                        <Metric
                          label={`Volume · ${unit}`}
                          value={fmtNum(Math.round(workoutVolume(w)))}
                        />
                        {(w.timer.elapsedMs > 0 || live) && (
                          <Metric label="Time" value={<Duration timer={w.timer} />} />
                        )}
                      </dl>
                    </div>
                    <span aria-hidden className="hidden text-muted sm:block">
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-5 text-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 font-display text-lg uppercase">
            {user?.email?.[0] ?? "?"}
          </span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium">{user?.email}</span> <RoleBadge />
            </p>
            <p className="text-xs text-muted">Your data syncs to your account.</p>
          </div>
        </div>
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

const WEEKLY_GOAL = 4;

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="card p-5">
      <div className="eyebrow">{label}</div>
      <div className="metric mt-3 text-3xl">
        {value}
        {unit && <span className="ml-1 text-sm font-medium text-muted">{unit}</span>}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[10px] tracking-wider text-muted uppercase">{label}</dt>
      <dd className="metric mt-0.5 text-[15px]">{value}</dd>
    </div>
  );
}

/** Apple-style activity ring: progress towards the weekly session goal. */
function GoalRing({ value, goal }: { value: number; goal: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, value / goal);
  return (
    <svg viewBox="0 0 80 80" className="size-24 shrink-0 -rotate-90" aria-hidden>
      <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="9" />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - p)}
        className="transition-[stroke-dashoffset] duration-700"
      />
    </svg>
  );
}
