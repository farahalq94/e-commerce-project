"use client";

import { setUnit, useAppData } from "@/lib/store";
import type { Unit } from "@shared/types";

const units: Unit[] = ["kg", "lb"];

export function UnitToggle() {
  const { unit } = useAppData();
  return (
    <div
      className="flex rounded-full border border-line bg-surface-2/70 p-1 text-xs"
      role="group"
      aria-label="Weight unit"
    >
      {units.map((u) => (
        <button
          key={u}
          type="button"
          aria-pressed={unit === u}
          onClick={() => setUnit(u)}
          className="rounded-full px-3 py-1 font-medium text-muted uppercase transition aria-pressed:bg-surface aria-pressed:text-foreground aria-pressed:shadow-soft"
        >
          {u}
        </button>
      ))}
    </div>
  );
}
