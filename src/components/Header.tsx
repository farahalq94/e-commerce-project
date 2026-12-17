import Link from "next/link";
import { Suspense } from "react";
import { ActiveMarker } from "./ActiveMarker";
import { AdminNavLink } from "./AdminNavLink";
import { CartButton } from "./CartButton";

const links = [
  { href: "/", label: "Workouts", match: ["/", "/workouts"] },
  { href: "/exercises", label: "Exercises", match: ["/exercises"] },
  { href: "/classes", label: "Classes", match: ["/classes", "/bookings"] },
  { href: "/routines", label: "Coach", match: ["/routines"] },
  { href: "/photos", label: "Photos", match: ["/photos"] },
];

const linkClass =
  "rounded-md px-2.5 py-1.5 text-muted transition hover:text-foreground has-data-active:bg-surface-2 has-data-active:text-foreground sm:px-3";

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4 sm:gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-accent text-xs font-bold text-accent-fg">
            GT
          </span>
          <span className="hidden sm:inline">Gym Tracker</span>
        </Link>
        <nav className="-my-2 flex min-w-0 flex-1 gap-0.5 overflow-x-auto py-2 text-sm whitespace-nowrap [scrollbar-width:none] sm:gap-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass}>
              {l.label}
              <Suspense fallback={null}>
                <ActiveMarker match={l.match} />
              </Suspense>
            </Link>
          ))}
          <AdminNavLink className={linkClass} />
        </nav>
        <CartButton />
      </div>
    </header>
  );
}
