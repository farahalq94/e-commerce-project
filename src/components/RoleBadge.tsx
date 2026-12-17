"use client";

import { useRole, type Role } from "@/lib/store";

export const ROLE_LABEL: Record<Role, string> = { member: "Member", admin: "Admin" };

/** Small label showing a role; the signed-in user's own role when `role` is left out. */
export function RoleBadge({ role }: { role?: Role }) {
  const mine = useRole();
  const r = role ?? mine;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase ${
        r === "admin" ? "bg-accent/12 text-accent ring-1 ring-accent/25" : "bg-surface-2 text-muted ring-1 ring-line"
      }`}
    >
      {ROLE_LABEL[r]}
    </span>
  );
}
