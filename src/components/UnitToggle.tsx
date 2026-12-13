"use client";

import { setUnit, useAppData } from "@/lib/store";
import type { Unit } from "@/lib/types";

const units: Unit[] = ["kg", "lb"];

export function UnitToggle() {
  const { unit } = useAppData();
  return (
    <div
      className="ml-auto flex rounded-lg border border-line p-0.5 text-xs"
      role="group"
      aria-label="Weight unit"
    >
      {units.map((u) => (
        <button
          key={u}
          type="button"
          aria-pressed={unit === u}
          onClick={() => setUnit(u)}
          className="rounded-md px-2.5 py-1 text-muted transition aria-pressed:bg-surface-2 aria-pressed:font-medium aria-pressed:text-foreground"
        >
          {u}
        </button>
      ))}
    </div>
  );
}
