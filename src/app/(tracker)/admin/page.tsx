"use client";

import { useEffect, useMemo, useState } from "react";
import { ROLE_LABEL, RoleBadge } from "@/components/RoleBadge";
import { field, Skeleton } from "@/components/ui";
import { formatTime, getClass, money } from "@/lib/classes";
import { formatDate, todayISO } from "@/lib/stats";
import { useAuth, useHydrated, useRole, type Role } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";

type Profile = Pick<Tables<"profiles">, "user_id" | "email" | "role" | "created_at">;
type Booking = Pick<
  Tables<"bookings">,
  "id" | "user_id" | "class_id" | "date" | "time" | "coach" | "price" | "attendee_name" | "attendee_email" | "booked_at"
>;

export default function AdminPage() {
  const hydrated = useHydrated();
  const role = useRole();
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
      {!hydrated ? (
        <div className="mt-6">
          <Skeleton />
        </div>
      ) : role !== "admin" ? (
        <p className="mt-2 text-sm text-muted">
          This page is for Admins. Your account is a Member. Ask an Admin if you need access.
        </p>
      ) : (
        <AdminTools />
      )}
    </div>
  );
}

function AdminTools() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const db = createClient();
    Promise.all([
      db.from("profiles").select("user_id, email, role, created_at").order("created_at"),
      db
        .from("bookings")
        .select("id, user_id, class_id, date, time, coach, price, attendee_name, attendee_email, booked_at")
        .order("date")
        .order("time"),
    ]).then(([p, b]) => {
      if (!live) return;
      if (p.error || b.error) return setLoadError(true);
      setProfiles(p.data);
      setBookings(b.data);
    });
    return () => {
      live = false;
    };
  }, []);

  const bookingCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of bookings) m.set(b.user_id, (m.get(b.user_id) ?? 0) + 1);
    return m;
  }, [bookings]);
  const emailOf = useMemo(() => new Map(profiles?.map((p) => [p.user_id, p.email]) ?? []), [profiles]);
  const today = todayISO();
  const upcoming = bookings.filter((b) => b.date >= today);
  const pastCount = bookings.length - upcoming.length;
  const admins = profiles?.filter((p) => p.role === "admin").length ?? 0;

  async function changeRole(p: Profile, next: Role) {
    if (next === p.role) return;
    if (p.user_id === user?.id && next !== "admin") {
      const ok = confirm("Remove your own Admin access? You won't be able to open this page afterwards.");
      if (!ok) return;
    }
    setSaving(p.user_id);
    setRoleError(null);
    const { data, error } = await createClient()
      .from("profiles")
      .update({ role: next })
      .eq("user_id", p.user_id)
      .select("user_id, email, role, created_at")
      .maybeSingle();
    setSaving(null);
    if (error || !data) {
      setRoleError(
        error?.message.includes("at least one admin")
          ? "Sorry, there must always be at least one Admin. Make someone else Admin first."
          : "Sorry, the role couldn't be changed. Please reload and try again.",
      );
      return;
    }
    if (p.user_id === user?.id) return location.reload();
    setProfiles((ps) => ps?.map((x) => (x.user_id === p.user_id ? data : x)) ?? ps);
  }

  if (loadError) {
    return (
      <p role="alert" className="mt-4 text-sm text-danger">
        Sorry, the admin data couldn&apos;t be loaded. Please reload the page.
      </p>
    );
  }
  if (!profiles) {
    return (
      <div className="mt-6">
        <Skeleton />
      </div>
    );
  }

  return (
    <>
      <p className="mt-1 text-sm text-muted">
        {profiles.length} {profiles.length === 1 ? "account" : "accounts"} · {admins}{" "}
        {admins === 1 ? "Admin" : "Admins"} · {upcoming.length} upcoming{" "}
        {upcoming.length === 1 ? "booking" : "bookings"}
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Members</h2>
        <p className="mt-1 text-sm text-muted">
          Everyone starts as a Member. Admins can see every account and booking, and change roles.
        </p>
        {roleError && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {roleError}
          </p>
        )}
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
          {profiles.map((p) => (
            <li key={p.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <span className="truncate">{p.email || "(no email)"}</span>
                  {p.user_id === user?.id && <span className="text-xs font-normal text-muted">you</span>}
                  <RoleBadge role={p.role} />
                </p>
                <p className="text-xs text-muted">
                  Joined {formatDate(p.created_at.slice(0, 10))} · {bookingCount.get(p.user_id) ?? 0}{" "}
                  {(bookingCount.get(p.user_id) ?? 0) === 1 ? "booking" : "bookings"}
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted">
                Role
                <select
                  value={p.role}
                  disabled={saving === p.user_id}
                  onChange={(e) => void changeRole(p, e.target.value as Role)}
                  aria-label={`Role for ${p.email}`}
                  className={`${field} py-1.5`}
                >
                  {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight">Upcoming class bookings</h2>
        <p className="mt-1 text-sm text-muted">
          Every member&apos;s bookings from today on.{pastCount > 0 && ` ${pastCount} past ${pastCount === 1 ? "booking" : "bookings"} not shown.`}
        </p>
        {upcoming.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
            No upcoming bookings yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
            {upcoming.map((b) => {
              const cls = getClass(b.class_id);
              return (
                <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {cls?.name ?? b.class_id}
                      <span className="ml-2 font-normal text-muted">
                        {formatDate(b.date)} · {formatTime(b.time)}
                        {b.coach && ` · ${b.coach}`}
                      </span>
                    </p>
                    <p className="text-xs text-muted">
                      {b.attendee_name} · {b.attendee_email}
                      {emailOf.get(b.user_id) && emailOf.get(b.user_id) !== b.attendee_email
                        ? ` · account ${emailOf.get(b.user_id)}`
                        : ""}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm tabular-nums">{money(Number(b.price))}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
