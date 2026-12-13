# SegmentedToggle

A two-to-four option switch for a single setting, used for the kg / lb weight unit.

Each option is a button with `aria-pressed`; the pressed one gets `surface-2` and `foreground`, the rest `muted`. `caption` size, `radius-lg` outside, `radius-md` segments. Wrap it in `role="group"` with an `aria-label`. Use for settings that change labels across the app, not for filtering lists (that is Chip).
