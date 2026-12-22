"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { btn, Skeleton } from "@/components/ui";
import {
  CLASSES,
  formatTime,
  getClass,
  money,
  spotsLeft,
  upcomingSessions,
} from "@shared/classes";
import { addToCart, removeFromCart, useAppData, useHydrated } from "@/lib/store";

export default function ClassesPage() {
  const hydrated = useHydrated();
  const { cart, bookings } = useAppData();
  const [type, setType] = useState("all");
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  const sessions = useMemo(() => (hydrated ? upcomingSessions(7) : []), [hydrated]);
  const days = useMemo(() => [...new Set(sessions.map((s) => s.date))], [sessions]);
  const day = pickedDay && days.includes(pickedDay) ? pickedDay : days[0];

  const inCart = new Set(cart.map((s) => s.id));
  const booked = new Set(bookings.map((b) => b.session.id));
  const visible = sessions.filter(
    (s) => s.date === day && (type === "all" || s.classId === type),
  );
  const selectedClass = type === "all" ? null : getClass(type);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3 text-accent">Studio schedule</p>
          <h1 className="display">Classes</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
            Pick a class, add it to your cart, and book your spot.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/bookings" className={btn.secondary}>
            My bookings{bookings.length ? ` (${bookings.length})` : ""}
          </Link>
          <Link href="/cart" className={btn.primary}>
            Cart{cart.length ? ` (${cart.length})` : ""}
          </Link>
        </div>
      </section>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Class type">
        <Chip active={type === "all"} onClick={() => setType("all")}>
          All classes
        </Chip>
        {CLASSES.map((c) => (
          <Chip key={c.id} active={type === c.id} onClick={() => setType(c.id)}>
            <span className="size-2 rounded-full" style={{ background: c.color }} />
            {c.name}
          </Chip>
        ))}
      </div>

      {selectedClass && (
        <div
          className="card relative overflow-hidden p-6 text-sm"
          style={{ backgroundImage: `radial-gradient(28rem 12rem at 100% 0%, color-mix(in oklab, ${selectedClass.color} 16%, transparent), transparent 70%)` }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-3xl">{selectedClass.name}</h2>
            <span className="text-muted">
              {selectedClass.duration} min · {selectedClass.level} ·{" "}
              {money(selectedClass.price)} per class
            </span>
          </div>
          <p className="mt-2 max-w-lg leading-relaxed text-muted">{selectedClass.description}</p>
        </div>
      )}

      {!hydrated ? (
        <Skeleton />
      ) : (
        <>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Day">
            {days.map((d) => {
              const date = new Date(`${d}T00:00`);
              const active = d === day;
              return (
                <button
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPickedDay(d)}
                  className="flex min-w-[4.25rem] shrink-0 flex-col items-center rounded-2xl border border-line bg-surface px-3 py-2.5 shadow-soft transition hover:-translate-y-px hover:border-foreground/25 aria-selected:border-foreground aria-selected:bg-foreground aria-selected:text-background"
                >
                  <span className="text-[10px] font-semibold tracking-[0.14em] uppercase opacity-70">
                    {d === days[0] && date.toDateString() === new Date().toDateString()
                      ? "Today"
                      : date.toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                  <span className="metric mt-1 text-2xl">{date.getDate()}</span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <p className="empty-state text-sm text-muted">
              No {selectedClass ? selectedClass.name : ""} classes left on this day. Try another
              day.
            </p>
          ) : (
            <ul className="space-y-3">
              {visible.map((s) => {
                const cls = getClass(s.classId)!;
                const isBooked = booked.has(s.id);
                const isInCart = inCart.has(s.id);
                const left = spotsLeft(s, isBooked);
                return (
                  <li
                    key={s.id}
                    className="card relative flex flex-wrap items-center gap-x-5 gap-y-3 overflow-hidden p-5 pl-6"
                  >
                    <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: cls.color }} />
                    <div className="w-20 shrink-0">
                      <div className="metric text-xl whitespace-nowrap">{formatTime(s.time)}</div>
                      <div className="mt-1 text-[10px] tracking-wider text-muted uppercase">{cls.duration} min</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[17px] font-semibold tracking-tight">{cls.name}</h3>
                      <p className="mt-0.5 text-xs text-muted">
                        with {s.coach} ·{" "}
                        <span className={left <= 3 ? "text-danger" : ""}>
                          {left === 0 ? "Full" : `${left} spot${left === 1 ? "" : "s"} left`}
                        </span>
                      </p>
                    </div>
                    <div className="flex w-full items-center justify-between gap-3 border-t border-line pt-3 sm:w-auto sm:border-0 sm:pt-0">
                      <span className="metric text-lg">{money(cls.price)}</span>
                      {isBooked ? (
                        <Link href="/bookings" className={`${btn.secondary} text-accent`}>
                          Booked ✓
                        </Link>
                      ) : isInCart ? (
                        <button
                          type="button"
                          onClick={() => removeFromCart(s.id)}
                          className={btn.secondary}
                          aria-label={`Remove ${cls.name} at ${formatTime(s.time)} from cart`}
                        >
                          In cart · Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(s)}
                          disabled={left === 0}
                          className={btn.primary}
                          aria-label={`Add ${cls.name} at ${formatTime(s.time)} to cart`}
                        >
                          {left === 0 ? "Full" : "Add to cart"}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-medium text-muted transition hover:text-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
    >
      {children}
    </button>
  );
}
