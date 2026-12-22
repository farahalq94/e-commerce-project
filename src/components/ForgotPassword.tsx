"use client";

import { useState, type FormEvent } from "react";
import { createRecoveryClient } from "@/lib/supabase/recovery";
import { requestPasswordReset, RESET_PATH } from "@shared/passwordReset";
import { btn, field } from "./ui";

/** Asks for an email address and sends a reset link to it. */
export function ForgotPassword({ initialEmail = "", onBack }: { initialEmail?: string; onBack?: () => void }) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const problem = await requestPasswordReset(
      createRecoveryClient(),
      email.trim(),
      `${window.location.origin}${RESET_PATH}`,
    );
    setBusy(false);
    setError(problem);
    setSent(!problem);
  }

  return (
    <div className="card mx-auto max-w-md p-6 sm:p-8">
      <p className="eyebrow text-accent">Forgot password</p>
      <h1 className="display mt-3">{sent ? "Check your email" : "Reset it"}</h1>
      {sent ? (
        <p role="status" className="mt-4 text-[15px] leading-relaxed text-muted">
          If {email.trim()} has an account, a reset link is on its way. It can take a few minutes, and
          may land in spam.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <p className="text-[15px] leading-relaxed text-muted">
            Enter your account&apos;s email, and we&apos;ll send you a link to choose a new password.
          </p>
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
          <button type="submit" disabled={busy} className={`${btn.primary} w-full`}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      {onBack && (
        <button type="button" onClick={onBack} className={`${btn.ghost} mt-4 -ml-3`}>
          ← Back to sign in
        </button>
      )}
    </div>
  );
}
