# Gym Tracker — design system

Gym Tracker is a training log with a class timetable: you log exercises, sets, reps and weight, time your workout and rests, then book CrossFit, Pilates and other classes. The interface stays out of the way between sets. It is calm, flat and green. Numbers are the content, so they are large, tabular and always readable at a glance with sweaty hands and a phone on a bench.

This system was built from the app's code (`farahalq94/e-commerce-project`, `main@fffd4f8`): `src/app/globals.css` for colour, the Tailwind classes in `src/components` and `src/app` for type, spacing, radii and components.

## Principles

1. **The set is the unit.** Every screen leads to logging or booking one thing quickly. One primary button per view.
2. **Numbers first.** Weights, reps, timers and prices use tabular figures. Timers use the mono family so digits don't jump.
3. **Flat, with borders.** Cards are `surface` with a 1px `line` border and `radius-xl`. No shadows except the one floating surface, the rest bar (`shadow-xl`).
4. **One colour does the work.** `accent` green means "go / done / selected". Everything else is neutral. `danger` is for destructive actions and scarcity only.
5. **Your data, your browser.** Everything is saved locally and instantly. The UI says "Saved automatically" instead of having a Save button.

## Content and voice

- Plain, short and encouraging, never hype. "Start your first workout to begin logging sets." not "Crush your goals! 💪".
- Sentence case everywhere: "Start workout", "My bookings", "Add to cart".
- Buttons are verb first and two or three words. Confirmations name the thing: "Delete this workout? This can't be undone."
- Empty states say what is missing and offer the one action that fills it.
- Numbers come with their unit in the label or right after: "Volume (kg)", "60 kg × 8", "45 min", "$20.00".
- Dates are short and local: "Thu, Dec 10, 2026"; times follow the reader's locale ("6:30 AM").
- No emoji. A few text glyphs act as icons: ✓ done or booked, × delete, ＋ add, ← back, › expand, ⏱ duration.

## Visual foundations

### Colour

Two themes, chosen by the operating system (`prefers-color-scheme`). Light is first and is the fallback.

| Token | Use it for |
|---|---|
| `background` | The page. |
| `surface` | Cards, inputs, chips, secondary buttons, the rest bar. |
| `surface-2` | Hover fills, the active nav item, the pressed toggle segment, skeletons. |
| `line` | 1px borders and dividers. |
| `foreground` | Text and headings. |
| `muted` | Labels, captions, dates, meta rows, placeholders, ghost buttons. |
| `accent` / `accent-fg` | Primary buttons, selected day, done sets, the running-timer dot, exercise names, focus. Text on an accent fill is always `accent-fg`. |
| `accent-soft` | The tint behind a completed set (accent at 10%). |
| `danger` | Delete or cancel, "Full", 3 or fewer spots left. Text only, never a fill. |
| `class-*` | Identity dots and bars for the six class types. Always next to the class name; never text, never behind text. |

**Contrast.** `foreground` and `muted` pass 4.5:1 on `background`, `surface` and `surface-2` in both themes. `accent` passes as text and with `accent-fg` on top. Light `accent` was `#16a34a` until commit `5050f74`, which was only 3.3:1 with white text; it is now `#15803d` (5.0:1) in both this system and the app. `line` is decorative (1.3:1 on `surface`), so inputs get their edge from the `accent` focus ring and their position, not from the border alone.

### Type

One family, **Geist** (sans), plus **Geist Mono** for timers. Both are loaded from Google Fonts by `next/font`; there are no font files to ship.

| Style | Size / line | Weight | Where |
|---|---|---|---|
| `page-title` | 24 / 32, −0.6px | 600 | One per page |
| `stat-value` | 24 / 32 | 600 | Stat tiles |
| `heading` | 16 / 24 | 500 | Card and row titles |
| `body` | 14 / 20 | 400 | Default UI text |
| `body-strong` | 14 / 20 | 500 | Primary buttons, prices |
| `caption` | 12 / 16 | 400 | Meta rows, column heads, labels |
| `micro` | 10 / 14 | 600 | Cart badge only |
| `timer` (mono) | 14 / 20 | 400 | Workout timer |
| `countdown` (mono) | 24 / 32 | 600 | Rest countdown |

### Space, radius and layout

- A 4px grid: `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-6` 24 · `space-8` 32 · `space-12` 48.
- Pages are one centred column, 768px max, with `space-4` side padding and `space-8` from the header. List items sit `space-3` apart; sections sit `space-6` to `space-8` apart.
- Radii grow with size: `radius-md` 6 for small controls, `radius-lg` 8 for buttons and inputs, `radius-xl` 12 for cards, `radius-2xl` 16 for the floating rest bar, `radius-full` for chips, dots and the badge.
- The header is sticky and 56px tall on `background` at 85% with a blur. The page keeps 128px of bottom padding for the rest bar.
- Phones (375px) are the primary target. Rows that would squeeze, such as the class row, wrap their action onto a second line instead of truncating the name.

### Motion

Short and functional: 150ms colour and opacity transitions on hover, a pulse on the running-timer dot and on skeletons, and a linear shrink on the rest progress bar. Nothing slides or bounces.

## Iconography

There is no icon library. The one drawn icon is the cart (`assets/Icons/cart.svg`: 24px, 1.8 stroke, round caps). Other icons are the text glyphs listed under Content and voice, set in the body font so they take the text colour. Class types are shown with colour dots, not pictures. There is no logo file. The mark is a 28px `accent` tile with "GT" in bold 12px `accent-fg`, then "Gym Tracker" in `body-strong`; it is rendered in code.

## Components

Each component has guidelines and a preview under `components/<Name>/`. `components/bundle.css` is a plain-CSS copy of the app's Tailwind classes (prefix `gt-`), and the previews are static markup styled by it. The app itself is React + Tailwind and uses the same tokens through CSS variables.

- **Actions:** Button (primary, secondary, ghost, danger), SegmentedToggle, Chip
- **Forms:** TextField, NumberInput
- **Data:** StatTile, WorkoutCard
- **Workout:** ExerciseCard (set rows with Done), WorkoutTimer, RestBar
- **Classes:** DayPicker, ClassRow, CartButton
- **Feedback:** EmptyState, Skeleton

## Accessibility rules

- Every glyph-only button gets an `aria-label` ("Delete set 2", "Mark set 1 done").
- Toggles and filters use `aria-pressed`, the day strip uses `role="tab"` and `aria-selected`, and the rest bar is `role="timer"`.
- Focus is visible: fields show an `accent` border and ring, and links and buttons a 2px `accent` outline with a 2px offset (`:focus-visible` in `src/app/globals.css`).
- Class colours never carry meaning alone: the name is always present.
- Destructive actions confirm first.

## Not synced

- The app's Tailwind classes were mirrored by hand into `bundle.css`; there is no React bundle, so previews are static renditions.
- The light `accent` value and the `focus-visible` outlines were proposed here and are now in the app (`5050f74`).
