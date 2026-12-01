"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Compass, Heart, History, MapPin, Utensils } from "lucide-react";
import type { Restaurant } from "@/lib/restaurants";
import { useSession } from "@/lib/auth";
import {
  DAYPART_COPY,
  getDayPart,
  normalizeArea,
  readRecentIds,
  readSavedIds,
  type DayPart,
} from "@/lib/personalization";
import RestaurantImage from "./RestaurantImage";
import MeetupsStrip from "./MeetupsStrip";
import { foodKind } from "@/lib/foodKind";
import { filterBySearch } from "@/lib/search";

// Two big pictures for the time of day.
const DAY_EMOJI: Record<DayPart, [string, string]> = {
  morning: ["☕", "🥐"],
  lunch: ["🍛", "🥗"],
  afternoon: ["🧋", "🍰"],
  dinner: ["🍽️", "🍕"],
  late: ["🌙", "🍜"],
};

// One bright look per area tile, cycled in order.
const AREA_TILES = [
  "from-orange-500 to-rose-500",
  "from-violet-600 to-fuchsia-500",
  "from-teal-600 to-emerald-500",
  "from-blue-600 to-sky-500",
  "from-pink-600 to-orange-400",
  "from-indigo-700 to-violet-500",
  "from-emerald-700 to-lime-600",
  "from-red-600 to-amber-500",
];

function Tile({ restaurant }: { restaurant: Restaurant }) {
  return (
    <Link
      href={`/restaurant/${restaurant.id}`}
      className="flex w-60 shrink-0 items-center gap-3 rounded-2xl border border-border bg-card p-2.5 transition-colors hover:border-primary"
    >
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
        <RestaurantImage restaurant={restaurant} width={160} compact />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-foreground">{restaurant.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {[restaurant.cuisine, normalizeArea(restaurant.area)].filter(Boolean).join(" · ")}
        </p>
      </div>
    </Link>
  );
}

export default function HomeDiscover({ restaurants }: { restaurants: Restaurant[] }) {
  const { user, profile } = useSession();
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];

  // Everything below that depends on the visitor's clock or browser storage
  // is read after mount — the server render stays neutral so it never
  // mismatches what the browser then shows.
  const [dayPart, setDayPart] = useState<DayPart | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock and localStorage only exist in the browser, so this must run after mount
    setDayPart(getDayPart());
    setRecentIds(readRecentIds());
    setSavedIds(readSavedIds());
  }, []);

  const byId = useMemo(() => new Map(restaurants.map((r) => [r.id, r])), [restaurants]);
  const recent = recentIds.map((id) => byId.get(id)).filter((r): r is Restaurant => !!r);
  const saved = savedIds.map((id) => byId.get(id)).filter((r): r is Restaurant => !!r);

  const areas = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of restaurants) {
      const area = normalizeArea(r.area);
      if (area) counts.set(area, (counts.get(area) ?? 0) + 1);
    }
    return (
      [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        // Counted with the same search the tile opens, so the numbers agree.
        .map(([area]): [string, number] => [area, filterBySearch(restaurants, area).length])
        .sort((a, b) => b[1] - a[1])
    );
  }, [restaurants]);

  const cuisines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of restaurants) {
      const first = r.cuisine?.split(/[,&/]/)[0]?.trim();
      if (first && first.toLowerCase() !== "restaurant") counts.set(first, (counts.get(first) ?? 0) + 1);
    }
    return [...counts.entries()]
      .filter(([, n]) => n >= 3)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([cuisine]): [string, number] => [cuisine, filterBySearch(restaurants, cuisine).length])
      .sort((a, b) => b[1] - a[1]);
  }, [restaurants]);

  const copy = dayPart ? DAYPART_COPY[dayPart] : null;

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      {/* Right-now context: the time, the visitor's name if known, and one-tap ways in */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-600 via-rose-600 to-fuchsia-600 p-5 text-white shadow-lg shadow-rose-500/25 sm:p-6">
        <span aria-hidden="true" className="absolute -right-10 -top-16 h-52 w-52 rounded-full bg-white/15" />
        <span aria-hidden="true" className="absolute -bottom-20 right-32 h-40 w-40 rounded-full bg-amber-300/25" />
        <div aria-hidden="true" className="absolute right-4 top-1/2 hidden -translate-y-1/2 items-center gap-3 sm:flex">
          {DAY_EMOJI[dayPart ?? "lunch"].map((emoji, i) => (
            <span
              key={i}
              style={{ animationDelay: `${i * 0.5}s` }}
              className="sc-icon-hop flex h-20 w-20 items-center justify-center rounded-full bg-white text-5xl shadow-xl lg:h-24 lg:w-24 lg:text-6xl"
            >
              {emoji}
            </span>
          ))}
        </div>
        <p className="relative flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-200">
          <Clock className="h-3.5 w-3.5" />
          {copy ? copy.greeting : "Hungry?"}
          {user && firstName ? `, ${firstName}` : ""}
        </p>
        <h2 className="relative mt-1 text-xl font-extrabold sm:max-w-[60%] sm:text-2xl">
          {copy ? copy.prompt : "Find a table, a deal, or someone to eat with."}
        </h2>
        <div className="relative mt-4 flex flex-wrap gap-2 sm:max-w-[65%]">
          {(copy?.chips ?? []).map((chip) => (
            <Link
              key={chip.href}
              href={chip.href}
              className="rounded-full bg-white px-4 py-2 text-sm font-bold text-rose-700 shadow transition-transform hover:scale-105 active:scale-95"
            >
              {chip.label}
            </Link>
          ))}
          <Link
            href="/explore"
            className="flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-bold text-white shadow transition-transform hover:scale-105 active:scale-95"
          >
            <MapPin className="h-4 w-4 text-brand-sunny" />
            Near me
          </Link>
        </div>
      </div>

      {recent.length > 0 && (
        <div>
          <h2 className="flex items-center gap-1.5 text-lg font-bold text-foreground">
            <History className="h-4 w-4 text-primary" />
            Pick up where you left off
          </h2>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {recent.map((r) => (
              <Tile key={r.id} restaurant={r} />
            ))}
          </div>
        </div>
      )}

      {saved.length > 0 && (
        <div>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-lg font-bold text-foreground">
              <Heart className="h-4 w-4 text-primary" />
              Your saved spots
            </h2>
            <Link href="/saved" className="text-sm font-semibold text-primary hover:underline">
              See all {saved.length}
            </Link>
          </div>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {saved.slice(0, 8).map((r) => (
              <Tile key={r.id} restaurant={r} />
            ))}
          </div>
        </div>
      )}

      <MeetupsStrip />

      {areas.length > 0 && (
        <div>
          <h2 className="flex items-center gap-1.5 text-lg font-bold text-foreground">
            <Compass className="h-4 w-4 text-primary" />
            Browse by area
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {areas.map(([area, count], i) => (
              <Link
                key={area}
                href={`/explore?q=${encodeURIComponent(area)}`}
                className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-md transition-transform hover:-translate-y-1 hover:shadow-xl active:scale-95 ${AREA_TILES[i % AREA_TILES.length]}`}
              >
                <span aria-hidden="true" className="absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/20" />
                <span
                  aria-hidden="true"
                  style={{ animationDelay: `${i * 0.18}s` }}
                  className="sc-icon-hop relative mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow"
                >
                  <MapPin className="h-5 w-5 text-primary" />
                </span>
                <p className="relative font-extrabold">{area}</p>
                <p className="relative text-xs font-medium text-white/90">
                  {count} place{count === 1 ? "" : "s"}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {cuisines.length > 0 && (
        <div>
          <h2 className="flex items-center gap-1.5 text-lg font-bold text-foreground">
            <Utensils className="h-4 w-4 text-primary" />
            What are you craving?
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {cuisines.map(([cuisine, count], i) => {
              const kind = foodKind(cuisine, "");
              return (
                <Link
                  key={cuisine}
                  href={`/explore?q=${encodeURIComponent(cuisine)}`}
                  style={{ backgroundColor: `${kind.color}17`, borderColor: `${kind.color}55` }}
                  className="group flex items-center gap-2 rounded-full border-2 py-1.5 pl-1.5 pr-4 text-sm font-bold text-foreground transition-transform hover:-translate-y-0.5 hover:scale-105 active:scale-95"
                >
                  <span
                    aria-hidden="true"
                    style={{ animationDelay: `${i * 0.15}s` }}
                    className="sc-icon-hop flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg shadow-sm"
                  >
                    {kind.emoji}
                  </span>
                  {cuisine} <span className="font-semibold text-muted-foreground">· {count}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
