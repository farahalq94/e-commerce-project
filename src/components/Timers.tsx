"use client";

import { useEffect } from "react";
import { useNow } from "@/lib/clock";
import { beep } from "@/lib/sound";
import { fmtDuration, timerElapsed } from "@/lib/stats";
import {
  adjustRest,
  pauseWorkoutTimer,
  resetWorkoutTimer,
  setRestSeconds,
  startRest,
  startWorkoutTimer,
  stopRest,
  useAppData,
} from "@/lib/store";
import type { Workout, WorkoutTimer as Timer } from "@/lib/types";
import { btn, field } from "./ui";

const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300];

/** Elapsed workout time with pause/resume and reset. */
export function WorkoutTimer({ workout }: { workout: Workout }) {
  const running = workout.timer.startedAt !== null;
  return (
    <div className="flex items-center gap-1 rounded-lg border border-line bg-surface py-1 pr-1 pl-3">
      <span
        className={`size-2 rounded-full ${running ? "animate-pulse bg-accent" : "bg-muted/50"}`}
        aria-hidden
      />
      <span className="min-w-14 px-1 font-mono text-sm tabular-nums" aria-label="Workout time">
        <Duration timer={workout.timer} />
      </span>
      <button
        type="button"
        onClick={() =>
          running ? pauseWorkoutTimer(workout.id) : startWorkoutTimer(workout.id)
        }
        className={btn.ghost}
      >
        {running ? "Pause" : workout.timer.elapsedMs ? "Resume" : "Start"}
      </button>
      <button
        type="button"
        onClick={() => {
          if (confirm("Reset the workout timer to 0:00?")) resetWorkoutTimer(workout.id);
        }}
        className={btn.ghost}
      >
        Reset
      </button>
    </div>
  );
}

/** Formatted timer value; only ticks while the timer is running. */
export function Duration({ timer }: { timer: Timer }) {
  return timer.startedAt ? (
    <LiveDuration timer={timer} />
  ) : (
    <>{fmtDuration(timer.elapsedMs)}</>
  );
}

function LiveDuration({ timer }: { timer: Timer }) {
  const now = useNow();
  return <>{fmtDuration(timerElapsed(timer, now || timer.startedAt || 0))}</>;
}

/** Pick the default rest length and start a rest manually. */
export function RestControls() {
  const { restSeconds } = useAppData();
  return (
    <div className="flex items-center gap-2">
      <label className="flex items-center gap-2 text-sm text-muted">
        Rest
        <select
          value={restSeconds}
          onChange={(e) => setRestSeconds(Number(e.target.value))}
          className={`${field} py-1.5`}
          aria-label="Default rest time"
        >
          {REST_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {fmtDuration(s * 1000)}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => startRest()} className={btn.secondary}>
        Start rest
      </button>
    </div>
  );
}

/** Floating countdown shown on every page while a rest is running. */
export function RestBar() {
  const { rest } = useAppData();
  if (!rest.endsAt) return null;
  return <RestCountdown endsAt={rest.endsAt} total={rest.total} />;
}

function RestCountdown({ endsAt, total }: { endsAt: number; total: number }) {
  const now = useNow();
  // `now` is 0 only during server render; treat that as "not started yet".
  const remainingMs = now ? Math.max(0, endsAt - now) : total * 1000;
  const finished = now > 0 && remainingMs === 0;

  useEffect(() => {
    if (finished) {
      beep();
      stopRest();
    }
  }, [finished]);

  const progress = total > 0 ? Math.min(1, remainingMs / (total * 1000)) : 0;

  return (
    <div
      role="timer"
      aria-live="off"
      className="fixed inset-x-4 bottom-4 z-20 mx-auto max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-xl"
    >
      <div
        className="h-1 bg-accent transition-[width] duration-200 ease-linear"
        style={{ width: `${progress * 100}%` }}
      />
      <div className="flex items-center gap-3 p-3">
        <div className="flex-1">
          <div className="text-xs text-muted">Rest</div>
          <div className="font-mono text-2xl font-semibold tabular-nums">
            {fmtDuration(Math.ceil(remainingMs / 1000) * 1000)}
          </div>
        </div>
        <button type="button" onClick={() => adjustRest(-15)} className={btn.secondary}>
          −15s
        </button>
        <button type="button" onClick={() => adjustRest(15)} className={btn.secondary}>
          +15s
        </button>
        <button type="button" onClick={stopRest} className={btn.primary}>
          Skip
        </button>
      </div>
    </div>
  );
}
