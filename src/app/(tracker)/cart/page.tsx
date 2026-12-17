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
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-2xl text-accent-fg shadow-[0_12px_32px_-12px_var(--accent)]">
          ✓
        </div>
        <h1 className="display mt-4">You&apos;re booked!</h1>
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
        <p className="eyebrow mb-3 text-accent">Checkout</p>
        <h1 className="display">Cart</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">Review your classes and confirm your booking.</p>
      </section>

      {items.length === 0 ? (
        <div className="empty-state">
          <p className="font-display text-3xl">Your cart is empty</p>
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
                className={`card flex items-center gap-4 p-5 ${available ? "" : "opacity-60"}`}
              >
                <span className="h-11 w-1 shrink-0 rounded-full" style={{ background: cls.color }} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15px] font-semibold">{cls.name}</h3>
                  <p className="text-xs text-muted">
                    {formatDate(s.date)} · {formatTime(s.time)} · {cls.duration} min · {s.coach}
                  </p>
                  {!available && (
                    <p className="mt-1 text-xs text-danger">
                      {booked.has(s.id) ? "Already booked" : "This class has already started"}
                    </p>
                  )}
                </div>
                <span className="metric text-base">{money(cls.price)}</span>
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
            className="card sticky top-24 space-y-4 p-6"
          >
            <div className="flex items-baseline justify-between">
              <span className="eyebrow">
                {bookable.length} class{bookable.length === 1 ? "" : "es"}
              </span>
              <span className="metric text-3xl">{money(total)}</span>
            </div>
            <label className="block text-sm">
              <span className="eyebrow">Full name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                className={`${field} mt-1.5 w-full`}
              />
            </label>
            <label className="block text-sm">
              <span className="eyebrow">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className={`${field} mt-1.5 w-full`}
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
