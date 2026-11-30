"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Award, MailCheck, MessagesSquare, X, Zap } from "lucide-react";
import { signUp, useSession } from "@/lib/auth";
import { HAS_ACCOUNT_KEY, PROMPT_SEEN_KEY, onOpenSignup, readFlag, setFlag } from "@/lib/signupNudge";

const AUTO_OPEN_DELAY_MS = 5000;
// Pages where an uninvited pop-up would get in the way.
const NO_AUTO_OPEN = ["/login", "/reset-password", "/admin", "/dashboard", "/privacy", "/terms", "/reserve"];

export default function SignupNudge() {
  const pathname = usePathname();
  const { user, loading } = useSession();
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState("");

  // Anyone who has been signed in here is not a first-time visitor any more.
  useEffect(() => {
    if (user) setFlag(HAS_ACCOUNT_KEY);
  }, [user]);

  // The header's "Sign up" button opens the same pop-up on demand.
  useEffect(() => onOpenSignup(() => setOpen(true)), []);

  // First visit only: pop up once, after they've had a moment to look around.
  useEffect(() => {
    if (loading || user || open) return;
    if (NO_AUTO_OPEN.some((path) => pathname.startsWith(path))) return;
    if (readFlag(HAS_ACCOUNT_KEY) || readFlag(PROMPT_SEEN_KEY)) return;

    let timer: ReturnType<typeof setTimeout>;
    function attempt() {
      const active = document.activeElement;
      const busy =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        document.querySelector('[role="dialog"]');
      // Don't interrupt someone mid-search or stack on another dialog.
      if (busy) {
        timer = setTimeout(attempt, AUTO_OPEN_DELAY_MS);
        return;
      }
      setFlag(PROMPT_SEEN_KEY);
      setOpen(true);
    }
    timer = setTimeout(attempt, AUTO_OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [loading, user, open, pathname]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const { data, error: signUpError } = await signUp(email.trim(), password, "", { account_type: "customer" });
    setSubmitting(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    // Supabase reports "success" with no identities for an email that's taken.
    if (data.user && data.user.identities?.length === 0) {
      setError("That email already has an account. Use Sign in instead.");
      return;
    }
    setPassword("");
    if (data.session) {
      setOpen(false);
      return;
    }
    setSentTo(email.trim());
  }

  return (
    <AnimatePresence>
      {open && !user && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="signup-nudge-title"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 80, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.95 }}
            transition={reduceMotion ? { duration: 0.15 } : { type: "spring", stiffness: 340, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-t-3xl bg-card p-6 shadow-2xl sm:rounded-3xl"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            {sentTo ? (
              <div className="py-4 text-center">
                <MailCheck className="mx-auto h-10 w-10 text-primary" />
                <h2 id="signup-nudge-title" className="mt-3 text-xl font-extrabold text-foreground">
                  One tap left
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  We sent a confirmation link to <span className="font-semibold text-foreground">{sentTo}</span>. Open
                  it to finish. Check your spam folder if you can&apos;t see it.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Keep browsing
                </button>
              </div>
            ) : (
              <>
                <motion.div
                  aria-hidden="true"
                  className="w-fit text-5xl"
                  animate={reduceMotion ? undefined : { y: [0, -12, 0], rotate: [0, -8, 8, 0] }}
                  transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.2 }}
                >
                  😍
                </motion.div>
                <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
                  <Zap className="h-3.5 w-3.5" />
                  5-second sign up
                </p>
                <h2 id="signup-nudge-title" className="mt-2 text-2xl font-extrabold text-foreground">
                  Hungry? Join foodpatrons
                </h2>
                <ul className="mt-3 flex flex-col gap-1.5 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    Earn member points when you book a table or claim an offer
                  </li>
                  <li className="flex items-start gap-2">
                    <MessagesSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    Post in the food community
                  </li>
                </ul>

                <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5">
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    aria-label="Email"
                    placeholder="Your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-full border border-border px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    aria-label="Password, at least 6 characters"
                    placeholder="Password (6+ characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-full border border-border px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                  {error && (
                    <p role="alert" className="text-sm text-red-600">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="signup-glow rounded-full bg-primary px-5 py-3.5 text-base font-bold text-primary-foreground transition-transform hover:bg-primary/90 active:scale-95 disabled:opacity-60"
                  >
                    {submitting ? "Signing you up…" : "Sign me up, it's free"}
                  </button>
                </form>

                <p className="mt-3 text-center text-xs text-muted-foreground">
                  Then tap the link we email you. By signing up you agree to our{" "}
                  <Link href="/terms" onClick={() => setOpen(false)} className="underline">
                    terms
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" onClick={() => setOpen(false)} className="underline">
                    privacy policy
                  </Link>
                  .
                </p>
                <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                  <Link href="/login" onClick={() => setOpen(false)} className="text-primary hover:underline">
                    I have an account
                  </Link>
                  <button type="button" onClick={() => setOpen(false)} className="text-muted-foreground hover:underline">
                    Maybe later
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
