import type { ReactNode } from "react";
import { AuthGate } from "@/components/AuthGate";

/** Workouts, exercises, classes, cart and bookings need an account. */
export default function TrackerLayout({ children }: { children: ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
