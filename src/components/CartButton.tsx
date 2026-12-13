"use client";

import Link from "next/link";
import { useAppData } from "@/lib/store";

export function CartButton() {
  const { cart } = useAppData();
  const count = cart.length;
  return (
    <Link
      href="/cart"
      aria-label={count ? `Cart, ${count} class${count === 1 ? "" : "es"}` : "Cart"}
      className="relative ml-auto grid size-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20.5 8H6.2" />
        <circle cx="9.5" cy="19.5" r="1.25" />
        <circle cx="17" cy="19.5" r="1.25" />
      </svg>
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-fg">
          {count}
        </span>
      )}
    </Link>
  );
}
