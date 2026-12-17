"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { dismissError, signIn, signUp, useAuth } from "@/lib/store";
import { btn, field } from "./ui";

/** Shows the page when signed in, the sign-in screen when not. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { status, error } = useAuth();
  // While loading, pages render their own skeletons (useHydrated is false).
  if (status === "signed-out") return <SignIn />;
  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm"
        >
          <p className="min-w-0 flex-1 text-danger">{error}</p>
          <button type="button" onClick={() => location.reload()} className={btn.secondary}>
            Reload
          </button>
          <button type="button" onClick={dismissError} className={btn.ghost} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
      {children}
    </>
  );
}

function SignIn() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    if (mode === "sign-in") {
      const err = await signIn(email.trim(), password);
      if (err) setError(err);
    } else {
      const res = await signUp(email.trim(), password);
      if (res.error) setError(res.error);
      else if (res.needsConfirmation) setCheckEmail(true);
    }
    setBusy(false);
  }

  if (checkEmail) {
    return (
      <div className="mx-auto max-w-sm py-12 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-2 text-sm text-muted">
          We sent a confirmation link to {email}. Open it in this browser to finish creating
          your account.
        </p>
        <button
          type="button"
          onClick={() => {
            setCheckEmail(false);
            setMode("sign-in");
          }}
          className={`${btn.secondary} mt-6`}
        >
          Back to sign in
        </button>
      </div>
    );
  }

  const signingUp = mode === "sign-up";

  return (
    <div className="mx-auto max-w-sm py-8">
      <h1 className="text-2xl font-semibold tracking-tight">
        {signingUp ? "Create your account" : "Sign in"}
      </h1>
      <p className="mt-1 text-sm text-muted">
        Your workouts and bookings are saved to your account, so they follow you to any device.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border border-line bg-surface p-4">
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
        <label className="block text-sm">
          <span className="text-muted">Password</span>
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signingUp ? "new-password" : "current-password"}
            className={`${field} mt-1 w-full`}
          />
          {signingUp && <span className="mt-1 block text-xs text-muted">At least 6 characters.</span>}
        </label>
        {signingUp && (
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
            New accounts start as <span className="font-medium text-foreground">Members</span>: log
            workouts, book classes and use the AI coach. An Admin can give your account Admin access.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${btn.primary} w-full`}>
          {busy ? "Please wait…" : signingUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        {signingUp ? "Already have an account?" : "New here?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(signingUp ? "sign-in" : "sign-up");
            setError(null);
          }}
          className="font-medium text-accent hover:underline"
        >
          {signingUp ? "Sign in" : "Create an account"}
        </button>
      </p>
    </div>
  );
}
