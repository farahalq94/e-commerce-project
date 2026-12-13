import Link from "next/link";
import { Suspense } from "react";
import { ActiveMarker } from "./ActiveMarker";
import { UnitToggle } from "./UnitToggle";

const links = [
  { href: "/", label: "Workouts", match: ["/", "/workouts"] },
  { href: "/exercises", label: "Exercises", match: ["/exercises"] },
];

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-4 sm:gap-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-accent text-xs font-bold text-accent-fg">
            GT
          </span>
          <span className="hidden sm:inline">Gym Tracker</span>
        </Link>
        <nav className="flex gap-1 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-1.5 text-muted transition hover:text-foreground has-data-active:bg-surface-2 has-data-active:text-foreground"
            >
              {l.label}
              <Suspense fallback={null}>
                <ActiveMarker match={l.match} />
              </Suspense>
            </Link>
          ))}
        </nav>
        <UnitToggle />
      </div>
    </header>
  );
}
