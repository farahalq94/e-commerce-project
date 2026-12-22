"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { ForgotPassword } from "@/components/ForgotPassword";
import { btn, field, Skeleton } from "@/components/ui";
import { signOut } from "@/lib/store";
import { createRecoveryClient } from "@/lib/supabase/recovery";
import { MIN_PASSWORD, recoveryTokens, RESET_PATH, saveNewPassword } from "@shared/passwordReset";

const noUpdates = () => () => {};

/** Where reset links lead: choose a new password, or ask for a new link if this one is no good. */
export function ResetPassword() {
  // The link's secret is after the "#", which only the browser can see.
  const hash = useSyncExternalStore(noUpdates, () => window.location.hash, () => null);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="card mx-auto max-w-md px-8 py-12 text-center">
        <p className="eyebrow text-accent">All set</p>
        <h1 className="display mt-3">Password changed</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          Sign in with your new password, here or in the phone app. For safety, your other devices will
          need to sign in again too.
        </p>
        <Link href="/" className={`${btn.primary} mt-6`}>
          Sign in
        </Link>
      </div>
    );
  }
  if (hash === null) return <Skeleton />;

  const tokens = recoveryTokens(hash);
  if (!tokens) {
    return (
      <>
        <p role="alert" className="mx-auto mb-4 max-w-md text-sm text-danger">
          This link has expired or was already used. You can ask for a new one below.
        </p>
        <ForgotPassword />
      </>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== again) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    const problem = await saveNewPassword(createRecoveryClient(), tokens!, password);
    if (!problem) {
      // Drop the used link from the address bar, and any old session in this browser.
      window.history.replaceState(null, "", RESET_PATH);
      setDone(true);
      await signOut();
    }
    setError(problem);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-4 p-6 sm:p-8">
      <p className="eyebrow text-accent">Reset password</p>
      <h1 className="display">Choose a new one</h1>
      <PasswordInput
        label="New password"
        hint={`At least ${MIN_PASSWORD} characters.`}
        value={password}
        onChange={setPassword}
      />
      <PasswordInput label="New password again" value={again} onChange={setAgain} />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${btn.primary} w-full`}>
        {busy ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}

function PasswordInput({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="eyebrow">{label}</span>
      <input
        required
        type="password"
        minLength={MIN_PASSWORD}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="new-password"
        className={`${field} mt-1.5 w-full`}
      />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
