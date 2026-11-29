"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Search, Heart, Store, Menu, X } from "lucide-react";
import Logo from "./Logo";
import NavProfileMenu from "./NavProfileMenu";
import NotificationBell from "./NotificationBell";
import { useSession } from "@/lib/auth";
import { nearestDistrict } from "@/lib/areas";
import { watchGrantedLocation } from "@/lib/geo";
import { openSignup, useHasAccount } from "@/lib/signupNudge";

const navLinks = [
  { href: "/explore", label: "Explore" },
  { href: "/offers", label: "Offers" },
  { href: "/events", label: "Events" },
  { href: "/community", label: "Community" },
  { href: "/saved", label: "Saved" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, loading } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [locationLabel, setLocationLabel] = useState("Bangladesh");

  const hasAccount = useHasAccount();
  // Someone who has never been signed in on this device gets the big sign-up button.
  const isNewVisitor = !loading && !user && hasAccount === false;

  useEffect(() => watchGrantedLocation((location) => setLocationLabel(nearestDistrict(location))), []);

  function isActive(href: string) {
    return pathname === href.split("?")[0];
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/">
          <Logo />
        </Link>

        <div className="hidden items-center gap-4 text-sm font-semibold text-foreground/70 lg:flex xl:gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className={`relative py-1 transition-colors hover:text-primary ${
                isActive(link.href) ? "text-primary" : ""
              }`}
            >
              {link.label}
              {isActive(link.href) && (
                <span className="absolute -bottom-[13px] left-0 right-0 h-0.5 rounded-full bg-primary" />
              )}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/explore"
            className="hidden items-center gap-1.5 rounded-full bg-muted px-3 py-2 text-sm font-semibold text-foreground/80 hover:bg-accent/30 sm:flex lg:hidden xl:flex"
          >
            <MapPin className="h-4 w-4 text-primary" />
            {locationLabel}
          </Link>
          <Link
            href="/explore"
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-foreground/80 hover:bg-accent/30"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href="/saved"
            aria-label="Saved"
            // On phones the bigger sign-up button needs this space; Saved stays in the menu.
            className={`h-9 w-9 items-center justify-center rounded-full bg-muted text-foreground/80 hover:bg-accent/30 lg:hidden ${
              isNewVisitor ? "hidden" : "flex"
            }`}
          >
            <Heart className="h-4 w-4" />
          </Link>
          <Link
            href="/list-your-business"
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-3.5 py-2 text-sm font-semibold text-foreground/80 hover:bg-muted lg:flex"
          >
            <Store className="h-4 w-4 text-primary" />
            List your business
          </Link>
          {user ? (
            <>
              <NotificationBell />
              <NavProfileMenu />
            </>
          ) : loading || hasAccount === null ? (
            // Still checking for a saved session: show a neutral placeholder so
            // signed-in people never see a "Sign In" button flash up.
            <span aria-hidden="true" className="h-9 w-20 animate-pulse rounded-full bg-border/60" />
          ) : isNewVisitor ? (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap px-1 py-2 text-xs font-semibold text-foreground/70 hover:text-primary sm:text-sm"
              >
                Sign In
              </Link>
              <button
                type="button"
                onClick={openSignup}
                className="signup-glow flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-transform hover:scale-105 active:scale-90 sm:px-5 sm:text-base"
              >
                Sign up
                <span className="hidden rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-bold uppercase xl:inline">
                  5 sec
                </span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              Sign In
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 hover:bg-muted lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-border bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${
                  isActive(link.href) ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-muted"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/list-your-business"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground/80 hover:bg-muted"
            >
              <Store className="h-4 w-4 text-primary" />
              List your business
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
