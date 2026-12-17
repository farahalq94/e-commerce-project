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
  "rounded-full px-3 py-1.5 font-medium text-muted transition hover:text-foreground has-data-active:bg-surface has-data-active:text-foreground has-data-active:shadow-soft sm:px-3.5";

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-line/70 bg-background/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Gym Tracker home">
          <span className="relative grid size-8 place-items-center rounded-full bg-foreground text-background">
            <span className="font-display text-[17px] leading-none italic">G</span>
            <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-background bg-accent" />
          </span>
          <span className="hidden font-display text-[22px] leading-none tracking-tight md:inline">
            Gym Tracker
          </span>
        </Link>
        <nav className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto rounded-full border border-line/70 bg-surface-2/70 p-1 text-[13px] whitespace-nowrap [scrollbar-width:none] sm:flex-none">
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
