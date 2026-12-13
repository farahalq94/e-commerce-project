"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { field, Skeleton } from "@/components/ui";
import { fmtNum, fmtSet, formatDate, summarizeExercises } from "@/lib/stats";
import { useAppData, useHydrated } from "@/lib/store";

export default function ExercisesPage() {
  const { workouts, unit } = useAppData();
  const hydrated = useHydrated();
  const [query, setQuery] = useState("");

  const all = useMemo(() => summarizeExercises(workouts), [workouts]);
  const q = query.trim().toLowerCase();
  const list = q ? all.filter((e) => e.key.includes(q)) : all;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">Exercises</h1>
        <p className="mt-1 text-sm text-muted">
          Personal bests and history for every exercise you have logged.
        </p>
      </section>

      {all.length > 0 && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exercises"
          aria-label="Search exercises"
          className={`${field} w-full`}
        />
      )}

      {!hydrated ? (
        <Skeleton />
      ) : all.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
          <p className="font-medium">Nothing logged yet</p>
          <p className="mt-1 text-sm text-muted">
            Exercises show up here once you log a set with reps.
          </p>
          <Link href="/" className="mt-4 inline-block text-sm text-accent hover:underline">
            Go to workouts →
          </Link>
        </div>
      ) : list.length === 0 ? (
        <p className="text-sm text-muted">No exercises match “{query}”.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((ex) => (
            <li key={ex.key}>
              <details className="group rounded-xl border border-line bg-surface">
                <summary className="flex cursor-pointer list-none items-center gap-4 p-4 [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium">{ex.name}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {ex.sessions.length} session{ex.sessions.length === 1 ? "" : "s"} · last{" "}
                      {formatDate(ex.sessions[0].date)}
                    </p>
                  </div>
                  <Sparkline
                    values={ex.sessions
                      .slice(0, 12)
                      .reverse()
                      .map((s) => s.bestE1rm || s.best.reps || 0)}
                  />
                  <div className="text-right">
                    <div className="text-sm font-medium tabular-nums">
                      {fmtSet(ex.bestSet, unit)}
                    </div>
                    <div className="text-xs text-muted">best set</div>
                  </div>
                  <span
                    aria-hidden
                    className="text-muted transition group-open:rotate-90"
                  >
                    ›
                  </span>
                </summary>
                <div className="border-t border-line px-4 py-3">
                  {ex.bestE1rm > 0 && (
                    <p className="mb-2 text-sm">
                      Estimated 1-rep max:{" "}
                      <span className="font-medium">
                        {fmtNum(ex.bestE1rm)} {unit}
                      </span>
                    </p>
                  )}
                  <ul className="divide-y divide-line">
                    {ex.sessions.slice(0, 10).map((s) => (
                      <li
                        key={s.workoutId}
                        className="flex items-baseline justify-between gap-4 py-2 text-sm"
                      >
                        <Link
                          href={`/workouts/${s.workoutId}`}
                          className="shrink-0 text-muted hover:text-foreground"
                        >
                          {formatDate(s.date)}
                        </Link>
                        <span className="text-right tabular-nums">
                          {s.sets.map((set) => fmtSet(set, unit)).join(", ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const w = 72;
  const h = 28;
  if (values.length < 2) return <div className="hidden w-[72px] sm:block" />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * (w - 4) + 2;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="hidden text-accent sm:block"
      aria-label="Progress trend"
      role="img"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
