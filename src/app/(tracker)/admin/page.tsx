"use client";

import { useEffect, useMemo, useState } from "react";
import { RoleBadge } from "@/components/RoleBadge";
import { btn, field, Skeleton } from "@/components/ui";
import { formatTime, getClass, money } from "@shared/classes";
import { formatDate, todayISO } from "@shared/stats";
import { useAuth, useHydrated, useRole, type Role } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import {
  changeRole,
  loadAdminData,
  markRefunded,
  REFUND_REASON,
  ROLE_LABEL,
  type AdminBooking,
  type Profile,
  type Refund,
} from "@shared/admin";

export default function AdminPage() {
  const hydrated = useHydrated();
  const role = useRole();
  return (
    <div>
      <p className="eyebrow mb-3 text-accent">Studio admin</p>
      <h1 className="display">Admin</h1>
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
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void loadAdminData(createClient()).then((data) => {
      if (!live) return;
      if (!data) return setLoadError(true);
      setProfiles(data.profiles);
      setBookings(data.bookings);
      setRefunds(data.refunds);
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

  async function setRole(p: Profile, next: Role) {
    if (next === p.role) return;
    if (p.user_id === user?.id && next !== "admin") {
      const ok = confirm("Remove your own Admin access? You won't be able to open this page afterwards.");
      if (!ok) return;
    }
    setSaving(p.user_id);
    setRoleError(null);
    const res = await changeRole(createClient(), p.user_id, next);
    setSaving(null);
    if (!res.ok) return setRoleError(res.reason);
    if (p.user_id === user?.id) return location.reload();
    setProfiles((ps) => ps?.map((x) => (x.user_id === p.user_id ? res.profile : x)) ?? ps);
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
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
        {profiles.length} {profiles.length === 1 ? "account" : "accounts"} · {admins}{" "}
        {admins === 1 ? "Admin" : "Admins"} · {upcoming.length} upcoming{" "}
        {upcoming.length === 1 ? "booking" : "bookings"}
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-semibold tracking-tight">Members</h2>
        <p className="mt-1 text-sm text-muted">
          Everyone starts as a Member. Admins can see every account and booking, and change roles.
        </p>
        {roleError && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {roleError}
          </p>
        )}
        <ul className="mt-4 divide-y divide-line card">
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
                  onChange={(e) => void setRole(p, e.target.value as Role)}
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

      <RefundsDue refunds={refunds} onSent={(id) => setRefunds((rs) => rs.filter((r) => r.id !== id))} />

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">Upcoming class bookings</h2>
        <p className="mt-1 text-sm text-muted">
          Every member&apos;s bookings from today on.{pastCount > 0 && ` ${pastCount} past ${pastCount === 1 ? "booking" : "bookings"} not shown.`}
        </p>
        {upcoming.length === 0 ? (
          <p className="empty-state mt-4 !py-8 text-sm text-muted">
            No upcoming bookings yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line card">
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

function RefundsDue({ refunds, onSent }: { refunds: Refund[]; onSent: (id: string) => void }) {
  const [failed, setFailed] = useState(false);

  async function sent(r: Refund) {
    if (!confirm(`Have you already refunded ${money(Number(r.amount))} in the Tap dashboard?`)) return;
    const ok = await markRefunded(createClient(), r.id);
    setFailed(!ok);
    if (ok) onSent(r.id);
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold tracking-tight">Refunds due</h2>
      <p className="mt-1 text-sm text-muted">
        Send each one from the Tap dashboard, using its charge number, then mark it here.
      </p>
      {failed && (
        <p role="alert" className="mt-3 text-sm text-danger">
          Sorry, that couldn&apos;t be saved. Please try again.
        </p>
      )}
      {refunds.length === 0 ? (
        <p className="empty-state mt-4 !py-8 text-sm text-muted">No refunds to send.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line card">
          {refunds.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {money(Number(r.amount))} · {r.payments?.attendee_name}
                  {r.payments?.live_mode === false && <span className="ml-2 text-xs text-muted">test payment</span>}
                </p>
                <p className="text-xs text-muted">
                  {getClass(r.class_id)?.name ?? r.class_id}, {formatDate(r.date)} · {REFUND_REASON[r.reason]} ·{" "}
                  {r.payments?.attendee_email}
                </p>
                <p className="mt-0.5 break-all text-xs text-muted">{r.payments?.tap_charge_id}</p>
              </div>
              <button type="button" onClick={() => void sent(r)} className={btn.secondary}>
                Mark as refunded
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
