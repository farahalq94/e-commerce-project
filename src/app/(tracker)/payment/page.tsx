"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { btn } from "@/components/ui";
import { reload } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import { paymentIdIn, watchPayment } from "@shared/payments";

const noUpdates = () => () => {};

/** Where Tap sends people back to. The result comes from our server, never from the address. */
export default function PaymentPage() {
  const search = useSyncExternalStore(noUpdates, () => window.location.search, () => "");
  const id = paymentIdIn(search);
  const [result, setResult] = useState<"paid" | "failed" | "unknown" | null>(null);

  useEffect(() => {
    if (!id) return;
    return watchPayment(createClient(), id, (status) => {
      setResult(status ?? "unknown");
      if (status === "paid") void reload();
    });
  }, [id]);

  if (result === "paid") {
    return (
      <Message eyebrow="Payment received" title="You're booked!" text="Your classes are paid for. See you there.">
        <Link href="/bookings" className={btn.primary}>
          View my bookings
        </Link>
        <Link href="/classes" className={btn.secondary}>
          Book more
        </Link>
      </Message>
    );
  }
  if (result === "failed") {
    return (
      <Message
        eyebrow="Not paid"
        title="Payment didn't go through"
        text="Nothing was booked. Your classes are still in your cart, so you can try again."
      >
        <Link href="/cart" className={btn.primary}>
          Back to cart
        </Link>
      </Message>
    );
  }
  if (result === "unknown" || !id) {
    return (
      <Message
        eyebrow="Payment"
        title="We couldn't confirm it yet"
        text="If you paid, your classes will show in My bookings soon. Please check there before paying again."
      >
        <Link href="/bookings" className={btn.primary}>
          View my bookings
        </Link>
      </Message>
    );
  }
  return (
    <Message eyebrow="Payment" title="Checking your payment…" text="This usually takes a few seconds. Please keep this page open." />
  );
}

function Message({
  eyebrow,
  title,
  text,
  children,
}: {
  eyebrow: string;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div role="status" className="card mx-auto max-w-md px-8 py-12 text-center">
      <p className="eyebrow text-accent">{eyebrow}</p>
      <h1 className="display mt-3">{title}</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-muted">{text}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
