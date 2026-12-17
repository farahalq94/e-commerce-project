"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg shadow-[0_8px_20px_-10px_var(--accent)] transition hover:-translate-y-px hover:shadow-[0_12px_24px_-10px_var(--accent)] active:translate-y-0 disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-medium transition hover:border-foreground/25 hover:bg-surface-2 disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted transition hover:bg-surface-2 hover:text-foreground",
  danger:
    "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger/10",
};

export const field =
  "card px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/70 hover:border-foreground/20 focus:border-accent focus:ring-4 focus:ring-accent/15";

/** Page title block: small label, serif headline, short description, optional actions. */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-3 text-accent">{eyebrow}</p>}
        <h1 className="display">{title}</h1>
        {description && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </section>
  );
}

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
      <div className="h-8 w-48 animate-pulse rounded-full bg-surface-2" />
      <div className="h-28 animate-pulse rounded-[1.25rem] bg-surface-2" />
      <div className="h-28 animate-pulse rounded-[1.25rem] bg-surface-2" />
    </div>
  );
}
