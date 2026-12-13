# ExerciseCard

One exercise in a workout: its name, a table of sets, and Add set.

Columns: set number, Previous (what was lifted in that set last session, `muted`), weight and reps (NumberInput), Done, delete. Ticking Done (`accent` fill, `accent-fg` ✓) tints the row `accent-soft`, fills blank weight/reps from Previous, and starts the rest timer. Add set copies the last set's values. The exercise name is an editable field set in `accent` `body-strong`. Removing an exercise with logged sets asks first.
