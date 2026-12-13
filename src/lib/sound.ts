"use client";

let ctx: AudioContext | null = null;

/** Call from a click handler so the browser lets us play sound later. */
export function primeAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    // Audio not available; the timer still works silently.
  }
}

/** Three short beeps plus a vibration on phones. */
export function beep() {
  navigator.vibrate?.([200, 100, 200]);
  if (!ctx) return;
  const t = ctx.currentTime;
  [0, 0.25, 0.5].forEach((offset, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.frequency.value = i === 2 ? 1046 : 880;
    gain.gain.setValueAtTime(0.0001, t + offset);
    gain.gain.exponentialRampToValueAtTime(0.3, t + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.2);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(t + offset);
    osc.stop(t + offset + 0.22);
  });
}
