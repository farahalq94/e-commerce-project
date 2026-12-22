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

export type Refund = Pick<
  Tables<"refunds">,
  "id" | "class_id" | "date" | "time" | "amount" | "reason"
> & { payments: Pick<Tables<"payments">, "attendee_name" | "attendee_email" | "tap_charge_id" | "live_mode"> | null };

/** Every account and booking, and refunds still to send, or null if they couldn't be loaded. */
export async function loadAdminData(
  db: SupabaseClient<Database>,
): Promise<{ profiles: Profile[]; bookings: AdminBooking[]; refunds: Refund[] } | null> {
  const [p, b, r] = await Promise.all([
    db.from("profiles").select("user_id, email, role, created_at").order("created_at"),
    db
      .from("bookings")
      .select("id, user_id, class_id, date, time, coach, price, attendee_name, attendee_email, booked_at")
      .order("date")
      .order("time"),
    db
      .from("refunds")
      .select("id, class_id, date, time, amount, reason, payments(attendee_name, attendee_email, tap_charge_id, live_mode)")
      .is("refunded_at", null)
      .order("created_at"),
  ]);
  return p.error || b.error || r.error ? null : { profiles: p.data, bookings: b.data, refunds: r.data };
}

export const REFUND_REASON: Record<string, string> = {
  cancelled: "Cancelled by the member",
  duplicate: "Paid twice for the same class",
};

/** Records that a refund was sent from the Tap dashboard. Returns whether it worked. */
export async function markRefunded(db: SupabaseClient<Database>, id: string): Promise<boolean> {
  const { data, error } = await db
    .from("refunds")
    .update({ refunded_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  return !error && !!data;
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
