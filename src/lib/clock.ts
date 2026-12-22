"use client";

import { useSyncExternalStore } from "react";
import { readClock, subscribeToClock } from "@shared/clock";

/** Current time in ms, re-rendering every 250ms. Returns 0 on the server. */
export function useNow() {
  return useSyncExternalStore(subscribeToClock, readClock, () => 0);
}
