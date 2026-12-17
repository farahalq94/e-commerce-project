"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useRole } from "@/lib/store";
import { ActiveMarker } from "./ActiveMarker";

/** The header's Admin link, shown to Admins only. The database enforces the real rules. */
export function AdminNavLink({ className }: { className: string }) {
  if (useRole() !== "admin") return null;
  return (
    <Link href="/admin" className={className}>
      Admin
      <Suspense fallback={null}>
        <ActiveMarker match={["/admin"]} />
      </Suspense>
    </Link>
  );
}
