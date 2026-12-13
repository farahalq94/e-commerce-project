# Icons

The app draws its few icons inline as SVG; this group holds the one real drawn icon.

- `cart.svg` — 24px stroke icon, 1.8 stroke, round caps and joins. Copied from `src/components/CartButton.tsx`. In code it uses `stroke="currentColor"` so it follows the text colour (`muted`, `foreground` on hover); this file is drawn in `foreground` (#111418) so it can be shown as a picture.

Other "icons" in the UI are plain text glyphs set in the body font: ✓ (done / booked), × (delete), ＋ (add), ← (back), › (expand), ⏱ (duration). Keep them as text so they inherit colour and size.
