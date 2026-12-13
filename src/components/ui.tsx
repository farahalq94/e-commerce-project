"use client";

import { useState, type InputHTMLAttributes } from "react";

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition hover:opacity-90 disabled:opacity-50",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm transition hover:bg-surface-2",
  ghost:
    "inline-flex items-center justify-center rounded-md px-2 py-1 text-sm text-muted transition hover:bg-surface-2 hover:text-foreground",
  danger:
    "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm text-danger transition hover:bg-danger/10",
};

export const field =
  "rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25";

const parseNum = (t: string) => (t === "" || t === "." ? null : Number(t));

/** Text input holding a number | null; keeps partial input like "62." while typing. */
export function NumberInput({
  value,
  onValueChange,
  decimal = false,
  className = "",
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: number | null;
  onValueChange: (v: number | null) => void;
  decimal?: boolean;
}) {
  const [text, setText] = useState(value?.toString() ?? "");
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    if (parseNum(text) !== value) setText(value?.toString() ?? "");
  }
  const pattern = decimal ? /^\d{0,5}(\.\d{0,2})?$/ : /^\d{0,4}$/;

  return (
    <input
      {...rest}
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      value={text}
      onChange={(e) => {
        const t = e.target.value.replace(",", ".");
        if (!pattern.test(t)) return;
        setText(t);
        setSynced(parseNum(t));
        onValueChange(parseNum(t));
      }}
      onFocus={(e) => e.target.select()}
      className={`${field} w-full px-2 text-center tabular-nums ${className}`}
    />
  );
}

export function Skeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-2" />
      <div className="h-24 animate-pulse rounded-xl bg-surface-2" />
      <div className="h-24 animate-pulse rounded-xl bg-surface-2" />
    </div>
  );
}
