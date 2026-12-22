"use client";

import { useSyncExternalStore } from "react";
import { createGymStore, INITIAL_STATE, type Role } from "@shared/store";
import { primeAudio } from "./sound";
import { createClient } from "./supabase/client";

/** The shared store, wired to the browser. The logic is in shared/store.ts. */

let client: ReturnType<typeof createClient> | null = null;

const store = createGymStore({
  db: () => (client ??= createClient()),
  storage: () => localStorage,
  onBackground: (flush) => {
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
  },
  emailRedirectTo: () => window.location.origin,
  onRestStart: primeAudio,
});

export const {
  dismissError,
  flushAll,
  signIn,
  signUp,
  signOut,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  startWorkoutTimer,
  pauseWorkoutTimer,
  resetWorkoutTimer,
  setUnit,
  setRestSeconds,
  startRest,
  adjustRest,
  stopRest,
  addToCart,
  removeFromCart,
  checkoutCart,
  cancelBooking,
  exportJSON,
  importJSON,
} = store;

const { subscribe, getState } = store;

export type { AuthStatus, Role } from "@shared/store";

export function useAppData() {
  return useSyncExternalStore(subscribe, () => getState().data, () => INITIAL_STATE.data);
}

export function useAuth() {
  return useSyncExternalStore(subscribe, getState, () => INITIAL_STATE);
}

/** The signed-in user's role: "admin" or "member". */
export function useRole(): Role {
  return useSyncExternalStore(subscribe, () => getState().role, () => "member");
}

/** True once the signed-in user's data has loaded. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => getState().status === "ready", () => false);
}
