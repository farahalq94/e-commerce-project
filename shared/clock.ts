/** A shared clock that ticks 4× a second while anything is subscribed to it. */
let now = 0;
let interval: ReturnType<typeof setInterval> | undefined;
const subscribers = new Set<() => void>();

export function subscribeToClock(cb: () => void) {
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

export function readClock() {
  // Must return the same value between ticks, so only seed it once.
  if (!now) now = Date.now();
  return now;
}
