"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { btn, field, Skeleton } from "@/components/ui";
import { formatTime, getClass, isUpcoming, money } from "@/lib/classes";
import { formatDate } from "@/lib/stats";
import { checkoutCart, removeFromCart, useAppData, useAuth, useHydrated } from "@/lib/store";
import type { Booking } from "@/lib/types";

export default function CartPage() {
  const hydrated = useHydrated();
  const { cart, bookings } = useAppData();
  const [name, setName] = useState("");
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  const [confirmed, setConfirmed] = useState<Booking[] | null>(null);

  if (!hydrated) return <Skeleton />;

  if (confirmed) {
    const total = confirmed.reduce((n, b) => n + b.price, 0);
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-accent text-xl text-accent-fg">
          ✓
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">You&apos;re booked!</h1>
        <p className="mt-2 text-sm text-muted">
          {confirmed.length} class{confirmed.length === 1 ? "" : "es"} booked for{" "}
          {confirmed[0]?.attendee.name}. Total {money(total)}, paid at the front desk.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/bookings" className={btn.primary}>
            View my bookings
          </Link>
          <Link href="/classes" className={btn.secondary}>
            Book more
          </Link>
        </div>
      </div>
    );
  }

  const booked = new Set(bookings.map((b) => b.session.id));
  const items = cart.map((s) => ({
    session: s,
    cls: getClass(s.classId)!,
    available: isUpcoming(s) && !booked.has(s.id),
  }));
  const bookable = items.filter((i) => i.available);
  const total = bookable.reduce((n, i) => n + i.cls.price, 0);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!bookable.length) return;
    setConfirmed(checkoutCart({ name: name.trim(), email: email.trim() }));
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">Cart</h1>
        <p className="mt-1 text-sm text-muted">Review your classes and confirm your booking.</p>
      </section>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line px-6 py-12 text-center">
          <p className="font-medium">Your cart is empty</p>
          <p className="mt-1 text-sm text-muted">Add CrossFit, Pilates and more from the schedule.</p>
          <Link href="/classes" className={`${btn.primary} mt-5`}>
            Browse classes
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[1fr_18rem] md:items-start">
          <ul className="space-y-3">
            {items.map(({ session: s, cls, available }) => (
              <li
                key={s.id}
                className={`flex items-center gap-4 rounded-xl border border-line bg-surface p-4 ${available ? "" : "opacity-60"}`}
              >
                <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: cls.color }} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-medium">{cls.name}</h3>
                  <p className="text-xs text-muted">
                    {formatDate(s.date)} · {formatTime(s.time)} · {cls.duration} min · {s.coach}
                  </p>
                  {!available && (
                    <p className="mt-1 text-xs text-danger">
                      {booked.has(s.id) ? "Already booked" : "This class has already started"}
                    </p>
                  )}
                </div>
                <span className="text-sm font-medium tabular-nums">{money(cls.price)}</span>
                <button
                  type="button"
                  onClick={() => removeFromCart(s.id)}
                  className={btn.ghost}
                  aria-label={`Remove ${cls.name} from cart`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          <form
            onSubmit={submit}
            className="space-y-4 rounded-xl border border-line bg-surface p-4"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">
                {bookable.length} class{bookable.length === 1 ? "" : "es"}
              </span>
              <span className="text-xl font-semibold tabular-nums">{money(total)}</span>
            </div>
            <label className="block text-sm">
              <span className="text-muted">Full name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                className={`${field} mt-1 w-full`}
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className={`${field} mt-1 w-full`}
              />
            </label>
            <button type="submit" disabled={!bookable.length} className={`${btn.primary} w-full`}>
              Confirm booking
            </button>
            <p className="text-center text-xs text-muted">Pay at the front desk when you arrive.</p>
          </form>
        </div>
      )}
    </div>
  );
}
