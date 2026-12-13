# TextField

Single-line inputs, selects and textareas share one look: `surface` fill, 1px `line`, `radius-lg`, `body` text.

Focus turns the border `accent` and adds a 2px `accent` ring at 25%. Placeholders are `muted` and show an example ("e.g. Bench Press") or last time's value, never the label. Labels sit above the field in `muted`; a field without a visible label needs `aria-label`. Required fields use the native `required` attribute. Note: `line` is 1.3:1 against `surface`, so the field's edge is faint — keep fields on `background` or inside a card, never on `surface-2`.
