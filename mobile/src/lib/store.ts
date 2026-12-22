import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { createGymStore } from '@shared/store';

import { supabase } from './supabase';

/** The shared store, wired to React Native. The logic is in shared/store.ts. */
const store = createGymStore({
  db: () => supabase,
  storage: () => AsyncStorage,
  onBackground: (flush) => {
    AppState.addEventListener('change', (state) => {
      if (state !== 'active') flush();
    });
  },
});

export const {
  dismissError,
  reload,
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
} = store;

export type { Role } from '@shared/store';

const { subscribe, getState } = store;

export const useAuth = () => useSyncExternalStore(subscribe, getState);
export const useAppData = () => useSyncExternalStore(subscribe, () => getState().data);
export const useRole = () => useSyncExternalStore(subscribe, () => getState().role);
/** True once the signed-in user's data has loaded. */
export const useReady = () => useSyncExternalStore(subscribe, () => getState().status === 'ready');
