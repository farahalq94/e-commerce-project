"use client";

import { usePathname } from "next/navigation";

/** Renders an empty marker when the current path matches, so the parent link can style itself. */
export function ActiveMarker({ match }: { match: string[] }) {
  const pathname = usePathname();
  const active = match.some((m) =>
    m === "/" ? pathname === "/" : pathname === m || pathname.startsWith(`${m}/`),
  );
  return active ? <span data-active hidden /> : null;
}
