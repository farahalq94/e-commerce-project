"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { dismissError, signIn, signUp, useAuth } from "@/lib/store";
import { MIN_PASSWORD } from "@shared/passwordReset";
import { ForgotPassword } from "./ForgotPassword";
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
          className="mb-8 flex flex-wrap items-center gap-3 rounded-2xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm"
        >
          <p className="min-w-0 flex-1 text-danger">{error}</p>
          <button
            type="button"
            onClick={() => location.reload()}
            className={btn.secondary}
          >
            Reload
          </button>
          <button
            type="button"
            onClick={dismissError}
            className={btn.ghost}
            aria-label="Dismiss"
          >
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
  const [forgot, setForgot] = useState(false);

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

  if (forgot) return <ForgotPassword initialEmail={email} onBack={() => setForgot(false)} />;

  if (checkEmail) {
    return (
      <div className="card mx-auto max-w-md px-8 py-12 text-center">
        <p className="eyebrow text-accent">One more step</p>
        <h1 className="display mt-3">Check your email</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          We sent a confirmation link to {email}. Open it in this browser to
          finish creating your account.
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
    <div className="grid items-stretch gap-6 md:grid-cols-[1.05fr_1fr]">
      <aside className="spotlight relative flex flex-col justify-between overflow-hidden p-8 sm:p-10">
        <div>
          <p className="eyebrow !text-current opacity-60">Gym Tracker</p>
          <h1 className="display mt-4">
            {signingUp ? (
              <>
                Begin your <em>practice.</em>
              </>
            ) : (
              <>
                Welcome <em>back.</em>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed opacity-70">
            Strength, recovery and ritual, in one place. Your training follows
            you to any device.
          </p>
        </div>
        <ul className="mt-10 space-y-3 text-sm">
          {[
            "Log every set, rep and kilo",
            "Book CrossFit, Pilates and more",
            "An AI coach that plans your week",
          ].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span
                className="grid size-5 place-items-center rounded-full bg-accent text-[10px] text-accent-fg"
                aria-hidden
              >
                ✓
              </span>
              <span className="opacity-85">{t}</span>
            </li>
          ))}
        </ul>
      </aside>

      <div className="flex flex-col justify-center">
        <h2 className="text-xl font-semibold tracking-tight">
          {signingUp ? "Create your account" : "Sign in"}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {signingUp ? "It takes a few seconds." : "Good to see you again."}
        </p>

        <form onSubmit={submit} className="card mt-6 space-y-4 p-5 sm:p-6">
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
          <label className="block text-sm">
            <span className="eyebrow">Password</span>
            <input
              required
              type="password"
              minLength={MIN_PASSWORD}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={signingUp ? "new-password" : "current-password"}
              className={`${field} mt-1.5 w-full`}
            />
            {signingUp && (
              <span className="mt-1 block text-xs text-muted">
                At least {MIN_PASSWORD} characters.
              </span>
            )}
          </label>
          {signingUp && (
            <p className="rounded-xl bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              New accounts start as{" "}
              <span className="font-medium text-foreground">Members</span>: log
              workouts, book classes and use the AI coach. An Admin can give
              your account Admin access.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className={`${btn.primary} w-full`}
          >
            {busy ? "Please wait…" : signingUp ? "Create account" : "Sign in"}
          </button>
        </form>

        {!signingUp && (
          <p className="mt-4 text-center text-sm">
            <button
              type="button"
              onClick={() => {
                setForgot(true);
                setError(null);
              }}
              className="font-medium text-accent hover:underline"
            >
              Forgot password?
            </button>
          </p>
        )}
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
    </div>
  );
}
