"use client";

import { useSyncExternalStore } from "react";

/** A shared clock that ticks 4× a second while any component is using it. */
let now = 0;
let interval: ReturnType<typeof setInterval> | undefined;
const subscribers = new Set<() => void>();

function subscribe(cb: () => void) {
  subscribers.add(cb);
  if (!interval) {
    now = Date.now();
    interval = setInterval(() => {
      now = Date.now();
      subscribers.forEach((s) => s());
    }, 250);
  }
  return () => {
    subscribers.delete(cb);
    if (!subscribers.size) {
      clearInterval(interval);
      interval = undefined;
    }
  };
}

function getSnapshot() {
  // Must return the same value between ticks, so only seed it once.
  if (!now) now = Date.now();
  return now;
}

/** Current time in ms, re-rendering every 250ms. Returns 0 on the server. */
export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}
