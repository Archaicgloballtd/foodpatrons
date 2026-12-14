"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Map as MapIcon, MapPin, Tag } from "lucide-react";
import { distanceKm, type Restaurant } from "@/lib/restaurants";
import { formatDistance, watchGrantedLocation, type Coords } from "@/lib/geo";
import { normalizeArea } from "@/lib/personalization";
import RestaurantImage from "./RestaurantImage";
import { comparePlaces } from "@/lib/ranking";
import { shareLocation } from "@/lib/visitorLocation";
import { trackAd } from "@/lib/ads";
import { useSponsored } from "./useSponsored";

const HOW_MANY = 6;
// Beyond this, calling something "near you" would be misleading.
const FAR_AWAY_KM = 30;

// Kept to the corners so they never cover the words; phones show only the top two.
const AROUND: [string, string][] = [
  ["🍕", "left-4 top-4 sm:left-[9%] sm:top-7"],
  ["🍔", "right-4 top-4 sm:right-[9%] sm:top-7"],
  ["🍜", "hidden sm:flex sm:left-[16%] sm:bottom-7"],
  ["🍰", "hidden sm:flex sm:right-[16%] sm:bottom-7"],
];

export default function NearYou({
  restaurants,
  location,
  onLocationFound,
}: {
  restaurants: Restaurant[];
  location: Coords | null;
  onLocationFound: (location: Coords) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [locating, setLocating] = useState(false);
  const [failed, setFailed] = useState(false);

  // Returning visitors who already allowed location see picks straight away.
  useEffect(() => watchGrantedLocation(onLocationFound), [onLocationFound]);

  const nearest = useMemo(() => {
    if (!location) return [];
    const usual = comparePlaces(location);
    return restaurants
      .flatMap((r) =>
        r.latitude != null && r.longitude != null && !r.rough_pin
          ? [{ restaurant: r, km: distanceKm(location, { lat: r.latitude, lng: r.longitude }) }]
          : [],
      )
      .sort((a, b) => usual(a.restaurant, b.restaurant))
      .slice(0, HOW_MANY);
  }, [restaurants, location]);

  const [ad] = useSponsored("restaurant_card");
  const adId = nearest.length > 0 ? ad?.id : undefined;
  useEffect(() => {
    if (adId) trackAd(adId, "impression");
  }, [adId]);

  function locate() {
    if (!navigator.geolocation) {
      setFailed(true);
      return;
    }
    setLocating(true);
    setFailed(false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        shareLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        onLocationFound({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      () => {
        setLocating(false);
        setFailed(true);
      },
      { timeout: 10000 },
    );
  }

  const closest = Math.min(...nearest.map((n) => n.km));
  const farAway = nearest.length > 0 && closest > FAR_AWAY_KM;

  return (
    <section id="near-you" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-8 sm:px-6">
      {!location || nearest.length === 0 ? (
        <div className="relative flex flex-col items-center overflow-hidden rounded-3xl bg-gradient-to-br from-secondary via-brand-purple to-fuchsia-600 px-5 py-8 text-center text-white shadow-lg shadow-brand-purple/30">
          {/* Food drifting around the edges. */}
          {AROUND.map(([emoji, place], i) => (
            <span
              key={emoji}
              aria-hidden="true"
              style={{ animationDelay: `${i * 0.3}s` }}
              className={`sc-icon-hop absolute flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl shadow-lg sm:h-14 sm:w-14 sm:text-3xl ${place}`}
            >
              {emoji}
            </span>
          ))}
          <div className="relative flex h-16 w-16 items-center justify-center">
            {/* Radar rings spreading out from the pin. */}
            <span aria-hidden="true" className="absolute inset-0 rounded-full bg-brand-sunny/60 motion-safe:animate-ping" />
            <span aria-hidden="true" className="absolute -inset-3 rounded-full border-2 border-white/30" />
            <motion.div
              aria-hidden="true"
              animate={reduceMotion ? undefined : { y: [0, -18, 0, -7, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 0.7, ease: "easeOut" }}
              className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/30 ring-4 ring-white"
            >
              <MapPin className="h-8 w-8" />
            </motion.div>
          </div>
          <h2 className="mt-5 text-xl font-extrabold sm:text-3xl">What&apos;s good near you?</h2>
          <p className="mt-1 max-w-md text-sm text-white/90">
            One tap and the closest places pop up right here. Your location is only used on your device to sort by
            distance.
          </p>
          <motion.button
            type="button"
            onClick={locate}
            disabled={locating}
            animate={reduceMotion || locating ? undefined : { scale: [1, 1.07, 1] }}
            transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 1 }}
            whileTap={{ scale: 0.92 }}
            className="relative mt-4 rounded-full bg-brand-sunny px-6 py-3 text-sm font-extrabold text-foreground shadow-lg hover:brightness-105 disabled:opacity-60"
          >
            {locating ? "Finding places near you…" : "Show restaurants near me"}
          </motion.button>
          {failed && (
            <p role="alert" className="mt-3 max-w-md rounded-xl bg-white px-3 py-2 text-xs text-red-700">
              We couldn&apos;t get your location. Allow location for this site in your browser, or{" "}
              <Link href="/explore" className="font-semibold underline">
                browse by area
              </Link>{" "}
              instead.
            </p>
          )}
        </div>
      ) : farAway ? (
        <div className="rounded-3xl border border-border bg-card px-5 py-6 text-center">
          <h2 className="text-lg font-bold text-foreground">We&apos;re not near you yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The closest place we list is about {formatDistance(closest)} away.
          </p>
          <Link href="/explore" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
            Browse all restaurants
          </Link>
        </div>
      ) : (
        <div>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">Best near you right now</h2>
              <p className="text-xs text-muted-foreground">
                Ordered by distance, then rating. Straight-line distance. Places without an exact map pin are left out. Where we don&apos;t have a restaurant&apos;s own photo, a sample food picture is shown.
              </p>
            </div>
            {/* Opens Explore with the map already centred on the visitor. */}
            <Link
              href="/explore?near=1"
              aria-label="See more on a map around you"
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-md transition-transform hover:bg-primary/90 active:scale-95"
            >
              <MapIcon className="h-4 w-4" />
              See more
            </Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {nearest.map(({ restaurant: r, km }, index) => {
              return (
                // Each card pops in one after another with a springy overshoot.
                <motion.div
                  key={r.id}
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.4, y: 50 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 17, delay: index * 0.13 }}
                  whileHover={reduceMotion ? undefined : { y: -5 }}
                  whileTap={{ scale: 0.96 }}
                  className="relative"
                >
                  {index === 0 && (
                    <motion.span
                      animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 0.9 }}
                      className="absolute -top-2.5 left-3 z-10 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground shadow"
                    >
                      👋 Top pick near you
                    </motion.span>
                  )}
                  <Link
                    href={`/restaurant/${r.id}`}
                    className={`flex h-full items-center gap-3 rounded-2xl border bg-card p-3 transition-colors hover:border-primary ${
                      index === 0 ? "border-primary pt-4" : "border-border"
                    }`}
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                      <RestaurantImage restaurant={r} width={200} compact />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">{r.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[r.cuisine, normalizeArea(r.area)].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                        <MapPin className="h-3 w-3" />
                        {formatDistance(km)}
                      </p>
                      {r.offer && (
                        <p className="mt-1 flex items-center gap-1 truncate text-xs font-semibold text-secondary">
                          <Tag className="h-3 w-3 shrink-0" />
                          <span className="truncate">{r.offer.title}</span>
                        </p>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
          {/* Paid, and kept apart from the ordered list above. */}
          {ad?.href && (
            <Link
              href={ad.href}
              onClick={() => trackAd(ad.id, "click")}
              className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-border bg-card p-3 hover:border-primary"
            >
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Sponsored
              </span>
              <span className="min-w-0 truncate text-sm font-bold text-foreground">{ad.title}</span>
              {ad.subtitle && <span className="hidden min-w-0 truncate text-xs text-muted-foreground sm:inline">{ad.subtitle}</span>}
              {location && ad.place?.latitude != null && ad.place.longitude != null && (
                <span className="ml-auto shrink-0 text-xs font-bold text-foreground">
                  {formatDistance(distanceKm(location, { lat: ad.place.latitude, lng: ad.place.longitude }))}
                </span>
              )}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
