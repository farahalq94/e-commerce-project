# NumberInput

A centred, tabular number field for weight and reps in a set row.

It is a text input with `inputmode="decimal"` (weight, up to two decimals, comma accepted) or `"numeric"` (reps, whole numbers), so partial input like `62.` survives typing. It selects its contents on focus. The placeholder shows the value from the previous session of the same exercise; an empty field means "not logged". Width: 68px for weight, 56px for reps.
