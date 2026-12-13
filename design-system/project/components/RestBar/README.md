# RestBar

A floating countdown between sets, pinned to the bottom of every page while a rest runs.

`surface` with `radius-2xl` and `shadow-xl` — the only floating surface in the app — max 448px wide, `space-4` from the edges. A 4px `accent` bar shrinks with the time left; the time is in the `countdown` style. Controls: −15s and +15s (secondary), Skip (primary). At zero it beeps three times, vibrates on phones, and closes. The page keeps 128px of bottom padding so it never covers the last control.
