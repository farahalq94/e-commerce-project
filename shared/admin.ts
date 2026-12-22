import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "./database.types";
import type { Role } from "./store";

/** Reads and role changes for Admins. The database enforces who may do this. */

export type Profile = Pick<Tables<"profiles">, "user_id" | "email" | "role" | "created_at">;
export type AdminBooking = Pick<
  Tables<"bookings">,
  | "id"
  | "user_id"
  | "class_id"
  | "date"
  | "time"
  | "coach"
  | "price"
  | "attendee_name"
  | "attendee_email"
  | "booked_at"
>;

export const ROLE_LABEL: Record<Role, string> = { member: "Member", admin: "Admin" };

/** Every account and booking, or null if they couldn't be loaded. */
export async function loadAdminData(
  db: SupabaseClient<Database>,
): Promise<{ profiles: Profile[]; bookings: AdminBooking[] } | null> {
  const [p, b] = await Promise.all([
    db.from("profiles").select("user_id, email, role, created_at").order("created_at"),
    db
      .from("bookings")
      .select("id, user_id, class_id, date, time, coach, price, attendee_name, attendee_email, booked_at")
      .order("date")
      .order("time"),
  ]);
  return p.error || b.error ? null : { profiles: p.data, bookings: b.data };
}

export type RoleChange = { ok: true; profile: Profile } | { ok: false; reason: string };

export async function changeRole(
  db: SupabaseClient<Database>,
  userId: string,
  role: Role,
): Promise<RoleChange> {
  const { data, error } = await db
    .from("profiles")
    .update({ role })
    .eq("user_id", userId)
    .select("user_id, email, role, created_at")
    .maybeSingle();
  if (!error && data) return { ok: true, profile: data };
  return {
    ok: false,
    reason: error?.message.includes("at least one admin")
      ? "Sorry, there must always be at least one Admin. Make someone else Admin first."
      : "Sorry, the role couldn't be changed. Please reload and try again.",
  };
}
