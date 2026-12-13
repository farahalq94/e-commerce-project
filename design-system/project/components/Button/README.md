# Button

Four variants for every action in the app; primary is the one thing the view is for.

- **Primary** (`accent` fill, `accent-fg` text, `body-strong`): one per view or per card. "Start workout", "Add to cart", "Confirm booking", "Finish". Disabled = 50% opacity (e.g. Add while the exercise field is empty).
- **Secondary** (`surface`, 1px `line`): everything else that is a real action — Export, Import, Add set, My bookings, −15s / +15s.
- **Ghost** (`muted` text, `surface-2` on hover, `radius-md`): small in-row controls — Pause, Reset, Remove, × delete set.
- **Danger** (`danger` text, 10% tint on hover): destructive actions only, and always behind a `confirm()` — Delete workout, Cancel booking. Never a red fill.

Labels are sentence case, verb first, two or three words. A leading glyph (＋) is allowed on add actions. Focus: 2px `accent` outline, 2px offset.

Consumer supplies: the label, `disabled`, and an `aria-label` when the visible label is only a glyph (×).
