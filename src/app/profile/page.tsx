"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Bell, BellRing, Heart, Trash2, LogOut, Store, ShieldCheck, Award, Gift, Copy, Check, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProfileDetailsForm from "@/components/ProfileDetailsForm";
import ProfilePhotoPicker from "@/components/ProfilePhotoPicker";
import { signOut, useSession } from "@/lib/auth";
import { initialsFor, readProfileDetails } from "@/lib/profileDetails";
import { tierForPoints, nextTier, POINTS_INFO } from "@/lib/membership";

const SAVED_KEY = "fp_saved_restaurant_ids";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, loading } = useSession();
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">("default");
  const [savedCount, setSavedCount] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);

  async function copyReferralLink() {
    if (!profile?.referral_code) return;
    await navigator.clipboard.writeText(`${window.location.origin}/login?ref=${profile.referral_code}`);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 1800);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only APIs (Notification, localStorage) unavailable during server render
    setNotifPermission("Notification" in window ? Notification.permission : "unsupported");
    try {
      const ids = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "[]");
      setSavedCount(Array.isArray(ids) ? ids.length : 0);
    } catch {
      setSavedCount(0);
    }
  }, []);

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  async function enableNotifications() {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setNotifPermission(result);
  }

  function clearSaved() {
    window.localStorage.removeItem(SAVED_KEY);
    setSavedCount(0);
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col">
        <Navbar />
        <main className="flex-1 px-6 py-16 text-center text-sm text-muted-foreground">Loading…</main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-1 flex-col">
        <Navbar />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <User className="h-6 w-6 text-primary" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-foreground">Your profile</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to save your details, manage notification settings, and keep track of your
            bookings in one place. Browsing, reserving, and claiming offers still work without an
            account.
          </p>
          <Link
            href="/login"
            className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Sign in
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const details = readProfileDetails(user);

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex items-start gap-4 sm:gap-5">
          <ProfilePhotoPicker url={details.avatarUrl} initials={initialsFor(profile?.full_name, user.email)} />
          <div className="min-w-0 flex-1 pt-2">
            <h1 className="break-words text-2xl font-bold text-foreground">{profile?.full_name || "Your profile"}</h1>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            {profile?.role && profile.role !== "customer" && (
              <span className="mt-1 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-primary">
                {profile.role}
              </span>
            )}
            {details.homeArea && (
              <p className="mt-1.5 flex items-center gap-1 text-sm text-foreground/70">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                {details.homeArea}
              </p>
            )}
            {details.bio && <p className="mt-1.5 break-words text-sm text-foreground/80">{details.bio}</p>}
            {details.favoriteFoods.length > 0 && (
              <ul aria-label="Favourite foods" className="mt-2 flex flex-wrap gap-1.5">
                {details.favoriteFoods.map((food) => (
                  <li key={food} className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                    {food}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {(profile?.role === "staff" || profile?.role === "admin") && (
          <div className="mt-5 flex flex-wrap gap-2">
            {(profile.role === "staff" || profile.role === "admin") && (
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground/80 hover:bg-muted"
              >
                <Store className="h-4 w-4 text-primary" />
                Restaurant dashboard
              </Link>
            )}
            {profile.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground/80 hover:bg-muted"
              >
                <ShieldCheck className="h-4 w-4 text-primary" />
                Admin dashboard
              </Link>
            )}
          </div>
        )}

        {/* About you */}
        <section id="about-you" className="mt-6 scroll-mt-20 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-bold text-foreground">About you</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Everything here is optional. Your photo, neighbourhood, about me and favourite foods aren&apos;t shown to
            other users.
          </p>
          <ProfileDetailsForm
            key={user.id}
            userId={user.id}
            email={user.email ?? ""}
            profile={profile}
            details={details}
          />
        </section>

        {/* Membership */}
        {profile && (
          <section className="mt-6 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent">
                <Award className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">{tierForPoints(profile.points)} member</h2>
                <p className="text-xs text-muted-foreground">{profile.points} points earned</p>
              </div>
            </div>
            {(() => {
              const next = nextTier(profile.points);
              if (!next) {
                return <p className="mt-3 text-xs text-muted-foreground">You&apos;ve reached the top tier.</p>;
              }
              return (
                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${next.progressPct}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {next.pointsNeeded} more point{next.pointsNeeded === 1 ? "" : "s"} to reach {next.tier}
                  </p>
                </div>
              );
            })()}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {POINTS_INFO.map((p) => (
                <span
                  key={p.action}
                  className="rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-foreground/70"
                >
                  +{p.points} · {p.action}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Invite friends */}
        {profile?.referral_code && (
          <section className="mt-6 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent">
                <Gift className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">Invite friends</h2>
                <p className="text-xs text-muted-foreground">Share your link — anyone who signs up through it is credited to you.</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={`foodpatrons.com/login?ref=${profile.referral_code}`}
                className="flex-1 truncate rounded-lg border border-border bg-muted px-3 py-2 text-sm text-foreground/80 outline-none"
              />
              <button
                type="button"
                onClick={copyReferralLink}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {linkCopied ? "Copied" : "Copy"}
              </button>
            </div>
          </section>
        )}

        {/* Settings & privacy */}
        <section id="settings" className="mt-6 scroll-mt-20 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-bold text-foreground">Settings &amp; privacy</h2>

          <div className="mt-4 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                {notifPermission === "granted" ? (
                  <BellRing className="h-4 w-4 text-primary" />
                ) : (
                  <Bell className="h-4 w-4 text-primary" />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Desktop notifications</p>
                <p className="text-xs text-muted-foreground">
                  {notifPermission === "granted"
                    ? "Enabled — restaurant staff and admins get live alerts for new activity."
                    : notifPermission === "denied"
                      ? "Blocked in your browser settings."
                      : notifPermission === "unsupported"
                        ? "Not supported in this browser."
                        : "Off — only relevant if you manage a restaurant."}
                </p>
              </div>
            </div>
            {notifPermission === "default" && (
              <button
                type="button"
                onClick={enableNotifications}
                className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground/80 hover:bg-muted"
              >
                Enable
              </button>
            )}
          </div>

          <div className="mt-4 flex items-start justify-between gap-3 border-t border-border pt-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Heart className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Saved restaurants</p>
                <p className="text-xs text-muted-foreground">
                  {savedCount} saved on this device — stored locally, not tied to your account.
                </p>
              </div>
            </div>
            {savedCount > 0 && (
              <button
                type="button"
                onClick={clearSaved}
                className="flex shrink-0 items-center gap-1 rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Link href="/reset-password" className="text-sm font-semibold text-primary hover:underline">
              Change password
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground/70 hover:bg-muted"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
