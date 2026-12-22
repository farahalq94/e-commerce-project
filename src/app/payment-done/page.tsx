import type { Metadata } from "next";

export const metadata: Metadata = { title: "Payment · Gym Tracker" };

/** Where Tap sends people who paid from the phone app. The app itself shows the result. */
export default function PaymentDonePage() {
  return (
    <div className="card mx-auto max-w-md px-8 py-12 text-center">
      <p className="eyebrow text-accent">Payment</p>
      <h1 className="display mt-3">Back to the app</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-muted">
        Close this page to return to Gym Tracker. The app will show whether your payment went through.
      </p>
    </div>
  );
}
