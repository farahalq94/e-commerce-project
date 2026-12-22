"use client";

import { useEffect } from "react";
import { useNow } from "@/lib/clock";
import { beep } from "@/lib/sound";
import { fmtDuration, restRemaining, timerElapsed } from "@shared/stats";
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
import type { Workout, WorkoutTimer as Timer } from "@shared/types";
import { btn, field } from "./ui";

const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300];

/** Elapsed workout time with pause/resume and reset. */
export function WorkoutTimer({ workout }: { workout: Workout }) {
  const running = workout.timer.startedAt !== null;
  return (
    <div className="flex items-center gap-1 rounded-full border border-line bg-surface py-1 pr-1 pl-4 shadow-soft">
      <span
        className={`size-2 rounded-full ${running ? "animate-pulse bg-accent" : "bg-muted/50"}`}
        aria-hidden
      />
      <span className="metric min-w-14 px-1 text-base" aria-label="Workout time">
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
  const remainingMs = now ? restRemaining(endsAt, total, now) : total * 1000;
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
      className="spotlight fixed inset-x-4 bottom-5 z-20 mx-auto max-w-md overflow-hidden !rounded-[1.5rem]"
    >
      <div
        className="h-1 rounded-r-full bg-accent transition-[width] duration-200 ease-linear"
        style={{ width: `${progress * 100}%` }}
      />
      <div className="flex items-center gap-3 p-3">
        <div className="flex-1">
          <div className="eyebrow !text-current opacity-60">Rest</div>
          <div className="metric mt-1 text-3xl">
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
