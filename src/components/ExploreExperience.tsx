"use client";

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { MapPin, Search, Sparkles, Star, ArrowDownAZ } from "lucide-react";
import type { Restaurant } from "@/lib/restaurants";
import { distanceKm } from "@/lib/restaurants";
import { categories, restaurantMatchesCategory } from "@/lib/categories";
import RestaurantCard from "./RestaurantCard";
import RestaurantMap from "./RestaurantMap";
import EmptyState from "./EmptyState";
import LazyMount from "./LazyMount";
import MeetupsStrip from "./MeetupsStrip";
import { useSearchSuggestions } from "./useSearchSuggestions";
import { byRating, filterBySearch, parseSearch } from "@/lib/search";
import { watchGrantedLocation } from "@/lib/geo";

type LocationStatus = "idle" | "loading" | "success" | "error";
type SortOption = "recommended" | "rating" | "distance" | "name";

const PAGE_SIZE = 24;

const SORT_OPTIONS: { value: SortOption; label: string; icon: typeof Sparkles }[] = [
  { value: "recommended", label: "Recommended", icon: Sparkles },
  { value: "distance", label: "Nearest", icon: MapPin },
  { value: "rating", label: "Top rated", icon: Star },
  { value: "name", label: "A–Z", icon: ArrowDownAZ },
];

export default function ExploreExperience({
  restaurants,
  error,
  topAd,
  sidebarAd,
  cardAd,
  initialCategory = "All",
  initialQuery = "",
}: {
  restaurants: Restaurant[];
  error: string | null;
  topAd?: ReactNode;
  sidebarAd?: ReactNode;
  cardAd?: ReactNode;
  initialCategory?: string;
  initialQuery?: string;
}) {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [categoryOverride, setCategoryOverride] = useState<string | null>(null);
  const category = categoryOverride ?? initialCategory;
  const [query, setQuery] = useState(initialQuery);
  // Null until the visitor picks a sort tile; until then the search words decide.
  const [sortChoice, setSortChoice] = useState<SortOption | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const asked = useMemo(() => parseSearch(query, restaurants), [query, restaurants]);
  const sortBy: SortOption =
    sortChoice ?? (asked.best ? "rating" : asked.near && userLocation ? "distance" : "recommended");

  const search = useSearchSuggestions({ query, restaurants, onSearch: runSuggestedSearch });

  const filtered = useMemo(() => {
    let list =
      category === "All" ? restaurants : restaurants.filter((r) => restaurantMatchesCategory(r, category));

    list = filterBySearch(list, query, asked);

    const sorted = [...list];

    // Places without a trustworthy pin sort after everything with a real distance.
    const away = (r: Restaurant) =>
      userLocation && r.latitude !== null && r.longitude !== null && !r.rough_pin
        ? distanceKm(userLocation, { lat: r.latitude, lng: r.longitude })
        : Number.MAX_VALUE;

    if (sortBy === "rating") {
      sorted.sort(byRating);
    } else if (sortBy === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "distance" && userLocation) {
      sorted.sort((a, b) => away(a) - away(b));
    } else if (sortBy === "recommended") {
      // Admin-featured spots always lead, whatever category is selected.
      // Behind those, nearest-to-you wins once we know where "you" is —
      // otherwise it falls back to the rating-sorted order from the DB.
      sorted.sort((a, b) => {
        const featuredDiff = (a.is_featured ? 0 : 1) - (b.is_featured ? 0 : 1);
        if (featuredDiff !== 0) return featuredDiff;
        return away(a) - away(b);
      });
    }

    return sorted;
  }, [restaurants, category, userLocation, query, asked, sortBy]);

  const ratedCount = filtered.filter((r) => r.rating).length;

  function getDistance(r: Restaurant): number | undefined {
    if (!userLocation || r.latitude === null || r.longitude === null || r.rough_pin) return undefined;
    return distanceKm(userLocation, { lat: r.latitude, lng: r.longitude });
  }

  function handleSortChange(value: SortOption) {
    setSortChoice(value);
    setVisibleCount(PAGE_SIZE);
    if (value === "distance" && !userLocation) handleUseMyLocation();
  }

  function handleCategoryChange(key: string) {
    setCategoryOverride(key);
    setVisibleCount(PAGE_SIZE);
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    setSortChoice(null);
    setVisibleCount(PAGE_SIZE);
  }

  // A suggestion is a complete search, so it replaces any filter chip too.
  function runSuggestedSearch(value: string) {
    handleQueryChange(value);
    setCategoryOverride("All");
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      return;
    }
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocationStatus("success");
      },
      () => setLocationStatus("error"),
      { timeout: 10000 },
    );
  }

  // Use the location straight away only if the visitor has already allowed it.
  // Otherwise wait for a tap: asking on arrival showed an error to anyone who said no.
  useEffect(
    () =>
      watchGrantedLocation((location) => {
        setUserLocation(location);
        setLocationStatus("success");
      }),
    [],
  );

  return (
    <div className="flex flex-1 flex-col">
      {/* Sticky top bar: the primary, always-visible way to narrow results */}
      <div className="sticky top-[57px] z-30 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locationStatus === "loading"}
            aria-label={locationStatus === "success" ? "Using your location" : "Use my location"}
            className={`flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-primary text-sm sm:w-auto sm:px-4 font-semibold transition-colors disabled:opacity-60 ${
              // On phones only the pin shows, filled in once the location is in use.
              locationStatus === "success" ? "bg-primary text-primary-foreground" : "text-primary hover:bg-primary/10"
            }`}
          >
            <MapPin className={`h-4 w-4 ${locationStatus === "loading" ? "animate-bounce" : ""}`} />
            <span className="hidden sm:inline">
              {locationStatus === "loading"
                ? "Locating…"
                : locationStatus === "success"
                  ? "Using your location"
                  : "Use my location"}
            </span>
          </button>
          <div className="relative flex min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-white px-3 py-2 focus-within:border-primary">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              enterKeyHint="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              {...search.inputProps}
              onFocus={search.openSuggestions}
              onBlur={search.closeSuggestions}
              aria-label="Search food, restaurant, or area"
              placeholder="Try “Gulshan best rated”"
              className="w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQueryChange("")}
                aria-label="Clear search"
                className="shrink-0 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
            {search.dropdown}
          </div>
        </div>
        {locationStatus === "error" && (
          <p className="mx-auto mt-2 max-w-6xl text-xs font-medium text-destructive">
            Couldn&apos;t access your location. Check your browser permissions.
          </p>
        )}

        {/* Filter chips */}
        <div className="mx-auto mt-3 flex max-w-6xl gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => handleCategoryChange("All")}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              category === "All" ? "bg-primary text-primary-foreground" : "border border-border bg-white text-foreground/80 hover:bg-muted"
            }`}
          >
            All
          </button>
          {categories.map(({ key, label, icon: Icon, color }) => (
            <button
              key={key}
              type="button"
              onClick={() => handleCategoryChange(key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                category === key
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-white text-foreground/80 hover:bg-muted"
              }`}
            >
              <Icon className="h-3.5 w-3.5" style={category === key ? undefined : { color }} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 sm:px-6">
        {topAd && <div className="mt-4">{topAd}</div>}

        {/* Map — comes right after the search bar so you can see what's around
            before scrolling into the list. Still lazy-mounted so the Leaflet
            chunk and marker icons don't load until this section is reached. */}
        <div className="mt-4">
          <LazyMount
            placeholder={
              <div className="flex h-80 items-center justify-center rounded-2xl bg-muted/60 text-sm text-muted-foreground sm:h-[420px]">
                Loading map…
              </div>
            }
          >
            <RestaurantMap restaurants={filtered} userLocation={userLocation} mapHeightClass="h-80 sm:h-[420px]" />
          </LazyMount>
        </div>

        <MeetupsStrip />

        {/* Results — browse and pick a restaurant to reserve */}
        <div className="mt-6">
          <h2 className="text-lg font-bold text-foreground">
            {filtered.length} restaurant{filtered.length === 1 ? "" : "s"}
            {category !== "All" ? ` · ${categories.find((c) => c.key === category)?.label ?? category}` : ""}
          </h2>

          {query && asked.best && filtered.length > 0 && (
            <p role="status" className="mt-2 rounded-xl bg-brand-sunny/15 px-3 py-2 text-sm text-foreground">
              {ratedCount === 0
                ? "None of these places has a rating yet, so there's no “best” to show. They're listed A–Z."
                : ratedCount === filtered.length
                  ? "Highest rated first."
                  : `Highest rated first. Only ${ratedCount} of these ${filtered.length} places ${ratedCount === 1 ? "has" : "have"} a rating so far.`}
            </p>
          )}
          {query && asked.cheap && (
            <p role="status" className="mt-2 text-xs text-muted-foreground">
              Showing places listed in the lowest price band (৳). Places with no price listed are left out.
            </p>
          )}

          {/* Sort tiles — tap to arrange, instead of a dropdown */}
          <div className="mt-3 mb-4 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSortChange(opt.value)}
                aria-pressed={sortBy === opt.value}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  sortBy === opt.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-white text-foreground/70 hover:bg-muted"
                }`}
              >
                <opt.icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            ))}
          </div>

          {error && <EmptyState mascot="sad" title="Couldn't load restaurants" description={error} />}
          {!error && filtered.length === 0 && (
            <EmptyState
              mascot="search"
              title={query ? `No matches for "${query}"` : "No restaurants match this filter"}
              description={query ? "Try a different search term or category." : "Try a different category."}
            />
          )}
          {filtered.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.slice(0, visibleCount).map((restaurant, i) => (
                  <Fragment key={restaurant.id}>
                    <RestaurantCard restaurant={restaurant} distanceKm={getDistance(restaurant)} />
                    {cardAd && i === 2 && cardAd}
                  </Fragment>
                ))}
              </div>
              {visibleCount < filtered.length && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                    className="rounded-full border border-border bg-white px-6 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
                  >
                    Show more ({filtered.length - visibleCount} left)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {sidebarAd && <div className="mt-6">{sidebarAd}</div>}
      </div>
    </div>
  );
}
