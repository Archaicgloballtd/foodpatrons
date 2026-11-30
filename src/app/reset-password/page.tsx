"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MailCheck } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import PasswordField from "@/components/PasswordField";
import { sendPasswordReset, useSession } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { friendlyAuthError, linkErrorFromHash } from "@/lib/authLinks";

// Read as soon as the page's code loads, before anything tidies the address.
const arrivalHash = typeof window !== "undefined" ? window.location.hash : "";

const BUTTON =
  "rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-60";

// Reached two ways: from the emailed reset link (which signs the person in), or
// by a signed-in user who wants a new password.
export default function ResetPasswordPage() {
  const { user, loading } = useSession();
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<"changed" | "sent" | null>(null);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(friendlyAuthError(error.message));
    else setDone("changed");
  }

  async function requestLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await sendPasswordReset(email.trim());
    setBusy(false);
    if (error) setError(friendlyAuthError(error.message));
    else setDone("sent");
  }

  const linkError = linkErrorFromHash(arrivalHash);

  return (
    <AuthShell>
      {done === "changed" ? (
        <div role="status" className="text-center">
          <CheckCircle2 className="mx-auto h-11 w-11 text-brand-turquoise" />
          <h1 className="mt-3 text-2xl font-extrabold">Password changed</h1>
          <p className="mt-2 text-sm text-muted-foreground">You&apos;re signed in with your new password.</p>
          <Link href="/" className={`mt-5 inline-block ${BUTTON}`}>
            Find somewhere to eat
          </Link>
        </div>
      ) : done === "sent" ? (
        <div role="status" className="text-center">
          <MailCheck className="mx-auto h-11 w-11 text-primary" />
          <h1 className="mt-3 text-2xl font-extrabold">Check your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            If there&apos;s an account for <span className="font-semibold text-foreground">{email.trim()}</span>, a reset
            link is on its way. Check your spam folder too.
          </p>
        </div>
      ) : loading ? (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Checking your link…
        </p>
      ) : user ? (
        <>
          <h1 className="text-2xl font-extrabold">Choose a new password</h1>
          <p className="mt-1 text-sm text-muted-foreground">For {user.email}</p>
          <form onSubmit={changePassword} className="mt-5 flex flex-col gap-3">
            <PasswordField
              label="New password (6+ characters)"
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className={BUTTON}>
              {busy ? "Saving…" : "Save new password"}
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold">Reset your password</h1>
          {linkError && (
            <p role="alert" className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
              {linkError} Ask for a new one below.
            </p>
          )}
          <p className="mt-1 text-sm text-muted-foreground">We&apos;ll email you a link to choose a new one.</p>
          <form onSubmit={requestLink} className="mt-5 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className={BUTTON}>
              {busy ? "Sending…" : "Email me a reset link"}
            </button>
          </form>
          <Link href="/login" className="mt-4 block text-center text-sm font-semibold text-primary hover:underline">
            Back to sign in
          </Link>
        </>
      )}
    </AuthShell>
  );
}
