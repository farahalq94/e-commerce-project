"use client";

import { useRole, type Role } from "@/lib/store";

export const ROLE_LABEL: Record<Role, string> = { member: "Member", admin: "Admin" };

/** Small label showing a role; the signed-in user's own role when `role` is left out. */
export function RoleBadge({ role }: { role?: Role }) {
  const mine = useRole();
  const r = role ?? mine;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
        r === "admin" ? "bg-accent/15 text-accent" : "bg-surface-2 text-muted"
      }`}
    >
      {ROLE_LABEL[r]}
    </span>
  );
}
