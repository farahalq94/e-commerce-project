# ClassRow

One scheduled class: time, class, coach, spots left, price, and its booking action.

States of the action: **Add to cart** (primary) → **In cart · Remove** (secondary) → **Booked ✓** (secondary, `accent` text, links to My bookings) or **Full** (primary, disabled). Spots left turn `danger` at 3 or fewer. The class dot uses its `class-*` token. Prices use the locale currency format. On phones the price and action wrap to their own row under a `line` divider.
