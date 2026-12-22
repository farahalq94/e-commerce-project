"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { btn, field, Skeleton } from "@/components/ui";
import { formatTime, money } from "@shared/classes";
import { formatDate } from "@shared/stats";
import { cartSummary } from "@shared/summary";
import { removeFromCart, useAppData, useAuth, useHydrated } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import { startCheckout } from "@shared/payments";

export default function CartPage() {
  const hydrated = useHydrated();
  const { cart, bookings } = useAppData();
  const [name, setName] = useState("");
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!hydrated) return <Skeleton />;

  const { lines, count, total } = cartSummary(cart, bookings);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!count) return;
    setBusy(true);
    setError(null);
    const res = await startCheckout(createClient(), { name: name.trim(), email: email.trim(), total, from: "web" });
    if (res.ok) return window.location.assign(res.url); // stay busy until Tap's page opens
    setError(res.reason);
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="eyebrow mb-3 text-accent">Checkout</p>
        <h1 className="display">Cart</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">Review your classes and pay to book your spot.</p>
      </section>

      {lines.length === 0 ? (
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
            {lines.map(({ session: s, cls, problem }) => (
              <li
                key={s.id}
                className={`card flex items-center gap-4 p-5 ${problem ? "opacity-60" : ""}`}
              >
                <span className="h-11 w-1 shrink-0 rounded-full" style={{ background: cls.color }} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15px] font-semibold">{cls.name}</h3>
                  <p className="text-xs text-muted">
                    {formatDate(s.date)} · {formatTime(s.time)} · {cls.duration} min · {s.coach}
                  </p>
                  {problem && <p className="mt-1 text-xs text-danger">{problem}</p>}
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
                {count} class{count === 1 ? "" : "es"}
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
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <button type="submit" disabled={!count || busy} className={`${btn.primary} w-full`}>
              {busy ? "Opening payment…" : `Pay ${money(total)}`}
            </button>
            <p className="text-center text-xs text-muted">You&apos;ll pay on Tap&apos;s secure page. Your spot is booked once the payment goes through.</p>
          </form>
        </div>
      )}
    </div>
  );
}
