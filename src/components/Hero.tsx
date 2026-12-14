"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { MapPin, Search, Sparkles, Compass } from "lucide-react";
import { IdeaRow, IdeaSides, useSearchIdeas } from "./SearchIdeas";
import { useSearchSuggestions } from "./useSearchSuggestions";
import { useSearchAttention } from "./useSearchAttention";
import { useSession } from "@/lib/auth";
import { shareLocation } from "@/lib/visitorLocation";
import type { Restaurant } from "@/lib/restaurants";

type LocationStatus = "idle" | "loading" | "success" | "error";

// Keeps white text readable on top of the photo without needing a heavy
// overlay (which is what hid the faces before).
const TEXT_SHADOW = "[text-shadow:0_1px_10px_rgba(11,16,41,0.55)]";

export default function Hero({
  onLocationFound,
  restaurants,
}: {
  onLocationFound: (location: { lat: number; lng: number }) => void;
  restaurants: Restaurant[];
}) {
  const router = useRouter();
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [searchQuery, setSearchQuery] = useState("");
  // Once someone has touched the search bar it stops asking for attention.
  const [searchUsed, setSearchUsed] = useState(false);
  const searchRef = useRef<HTMLFormElement>(null);
  const { controls, restingShadow, placeholder } = useSearchAttention(searchRef, searchUsed);

  const ideas = useSearchIdeas(restaurants);

  function runSearch(query: string) {
    const q = query.trim();
    router.push(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
  }

  const search = useSearchSuggestions({
    query: searchQuery,
    restaurants,
    onSearch: (query) => {
      setSearchQuery(query);
      runSearch(query);
    },
  });
  const { user, profile } = useSession();
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      return;
    }
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const here = { lat: position.coords.latitude, lng: position.coords.longitude };
        shareLocation(here);
        onLocationFound(here);
        setLocationStatus("success");
        // The nearby picks pop in right below, so bring them into view.
        document.getElementById("near-you")?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      () => setLocationStatus("error"),
      { timeout: 10000 },
    );
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    search.closeSuggestions();
    runSearch(searchQuery);
  }

  function handleSearchFocus() {
    setSearchUsed(true);
    search.openSuggestions();
    // Lift the box when the list wouldn't fit under it. On phones always, because
    // the keyboard is about to cover the lower half of the screen.
    const box = searchRef.current?.getBoundingClientRect();
    if (box && (window.innerWidth < 640 || box.bottom + 410 > window.innerHeight)) {
      searchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    // Generous top padding on purpose: the group photo's faces sit at the top
    // of the backdrop, and the heading starts below them instead of over them.
    <section className="relative overflow-x-clip border-b border-border bg-[#f57224] bg-[linear-gradient(90deg,#f26a2a_28%,#2c2a6e_40%,#2c2a6e_60%,#f9801f_72%)] px-4 pb-0 pt-44 text-center sm:px-6 sm:pt-52">
      {/* Brand poster as the hero backdrop. The file is pre-cropped to just
          the group photo (the poster's own headline and app-store badges are
          cut off) so it stays clean at any screen width. */}
      <div
        aria-hidden="true"
        // On very wide screens the photo stops growing, so it isn't stretched soft,
        // and its edges fade into matching colours.
        className="absolute inset-0 mx-auto max-w-[1600px] bg-cover bg-no-repeat saturate-[0.92] min-[1601px]:[mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
        style={{ backgroundImage: "url(/brand/hero-people-hd.webp)", backgroundPosition: "center 6%" }}
      />
      {/* Shade only behind the words and search bar, so both ends stay bright. */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 38rem 68% at 50% 68%, rgb(50 31 99 / 0.82), rgb(50 31 99 / 0.55) 55%, transparent)",
        }}
      />
      <IdeaSides ideas={ideas} />

      <div className="relative">
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-secondary shadow-sm ring-1 ring-border backdrop-blur"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          {user ? `Welcome back${firstName ? `, ${firstName}` : ""}!` : "Find restaurant deals and book tables in Dhaka."}
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className={`mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl ${TEXT_SHADOW}`}
        >
          Where do you want to{" "}
          {/* Same yellow as the poster's own headline — the brand orange
              vanishes into the poster's orange backdrop. */}
          <span className="text-brand-sunny">eat</span>{" "}
          today?
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className={`mx-auto mt-3 max-w-xl text-base text-white sm:mt-4 sm:text-lg ${TEXT_SHADOW}`}
        >
          Discover nearby restaurants, live offers, and tables in a few clicks.
        </motion.p>

        {/* Search bar. It pops to catch the eye; see useSearchAttention. */}
        <motion.form
          ref={searchRef}
          initial={{ opacity: 0, scale: 0.92, boxShadow: restingShadow }}
          animate={controls}
          className="relative z-30 mx-auto mt-7 flex max-w-lg scroll-mt-20 items-center gap-2 rounded-full border-2 border-primary/60 bg-white p-1.5 pl-4 focus-within:border-primary"
          onSubmit={handleSearchSubmit}
        >
          <Search className="h-5 w-5 shrink-0 text-primary" />
          <input
            type="text"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            {...search.inputProps}
            onFocus={handleSearchFocus}
            onBlur={search.closeSuggestions}
            aria-label="Search food, restaurant, or area"
            placeholder={placeholder}
            className="w-full min-w-0 flex-1 bg-transparent py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:bg-primary/90 active:scale-95"
          >
            Search
          </button>
          {search.dropdown}
        </motion.form>

        {/* Use my location + Explore offers */}
        <div className="mx-auto mt-3 flex max-w-lg flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locationStatus === "loading"}
            className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground transition-transform hover:bg-muted active:scale-95 disabled:opacity-60"
          >
            <MapPin className="h-4 w-4 text-primary motion-safe:animate-bounce" />
            {locationStatus === "loading" ? "Locating…" : "Restaurants near me"}
          </button>
          <Link
            href="/offers"
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground shadow-sm ring-1 ring-white/40 transition-transform hover:bg-secondary/90 active:scale-95"
          >
            <Compass className="h-4 w-4" />
            Explore offers
          </Link>
        </div>

        {locationStatus === "success" && (
          <p className={`mt-2 text-xs font-semibold text-emerald-200 ${TEXT_SHADOW}`}>
            Location found. Your nearest places are just below.
          </p>
        )}
        {locationStatus === "error" && (
          <p className={`mt-2 text-xs font-semibold text-red-200 ${TEXT_SHADOW}`}>
            Couldn&apos;t access your location. Check your browser permissions.
          </p>
        )}

        <div className="mx-auto mt-6 max-w-4xl pb-10 sm:pb-28">
          <IdeaRow ideas={ideas} textShadow={TEXT_SHADOW} />
        </div>
      </div>
    </section>
  );
}
