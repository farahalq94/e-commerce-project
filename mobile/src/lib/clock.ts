import { useSyncExternalStore } from 'react';

import { readClock, subscribeToClock } from '@shared/clock';

/** Current time in ms, re-rendering every 250ms. */
export const useNow = () => useSyncExternalStore(subscribeToClock, readClock);
