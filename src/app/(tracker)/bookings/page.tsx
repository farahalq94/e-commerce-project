"use client";

import Link from "next/link";
import { btn, Skeleton } from "@/components/ui";
import { formatTime, getClass, isUpcoming, money, sessionStart } from "@/lib/classes";
import { formatDate } from "@/lib/stats";
import { cancelBooking, useAppData, useHydrated } from "@/lib/store";
import type { Booking } from "@/lib/types";

const byStart = (a: Booking, b: Booking) =>
  sessionStart(a.session).getTime() - sessionStart(b.session).getTime();

export default function BookingsPage() {
  const hydrated = useHydrated();
  const { bookings } = useAppData();

  const upcoming = bookings.filter((b) => isUpcoming(b.session)).sort(byStart);
  const past = bookings.filter((b) => !isUpcoming(b.session)).sort((a, b) => byStart(b, a));

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3 text-accent">Your schedule</p>
          <h1 className="display">My bookings</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">Classes you have booked.</p>
        </div>
        <Link href="/classes" className={btn.primary}>
          Book a class
        </Link>
      </section>

      {!hydrated ? (
        <Skeleton />
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <p className="font-display text-3xl">No bookings yet</p>
          <p className="mt-1 text-sm text-muted">Book a CrossFit, Pilates or other class.</p>
        </div>
      ) : (
        <>
          <BookingList title="Upcoming" items={upcoming} cancellable />
          {past.length > 0 && <BookingList title="Past" items={past} />}
        </>
      )}
    </div>
  );
}

function BookingList({
  title,
  items,
  cancellable = false,
}: {
  title: string;
  items: Booking[];
  cancellable?: boolean;
}) {
  return (
    <section className="space-y-3">
      <h2 className="eyebrow">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted">Nothing here.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((b) => {
            const cls = getClass(b.session.classId);
            return (
              <li
                key={b.id}
                className={`card flex items-center gap-4 p-5 ${cancellable ? "" : "opacity-70"}`}
              >
                <span
                  className="h-11 w-1 shrink-0 rounded-full"
                  style={{ background: cls?.color }}
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15px] font-semibold">{cls?.name ?? "Class"}</h3>
                  <p className="text-xs text-muted">
                    {formatDate(b.session.date)} · {formatTime(b.session.time)} · with{" "}
                    {b.session.coach} · {money(b.price)}
                  </p>
                </div>
                {cancellable && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Cancel your ${cls?.name ?? "class"} booking?`))
                        cancelBooking(b.id);
                    }}
                    className={btn.danger}
                  >
                    Cancel
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
