# WorkoutTimer

The elapsed time of a workout, with pause/resume and reset.

It starts when a workout is created and pauses on Finish. Running: a pulsing `accent` dot; paused: `muted` dot at 50%. Time in the `timer` style (mono, tabular), `m:ss` under an hour, `h:mm:ss` after. Reset asks first. The time is stored as accumulated ms plus a start stamp, so it keeps counting across reloads.
