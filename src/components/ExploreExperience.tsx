"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search, Sparkles, Star, ArrowDownAZ, SlidersHorizontal, Wallet, X } from "lucide-react";
import type { Restaurant } from "@/lib/restaurants";
import { distanceKm } from "@/lib/restaurants";
import { categories, restaurantMatchesCategory } from "@/lib/categories";
import RestaurantCard from "./RestaurantCard";
import RestaurantMap from "./RestaurantMap";
import EmptyState from "./EmptyState";
import LazyMount from "./LazyMount";
import MeetupsStrip from "./MeetupsStrip";
import { useSearchSuggestions } from "./useSearchSuggestions";
import { filterBySearch, parseSearch } from "@/lib/search";
import { comparePlaces } from "@/lib/ranking";
import { shareLocation } from "@/lib/visitorLocation";
import AdSlotList from "./AdSlotList";
import { askLocationQuietly, watchGrantedLocation } from "@/lib/geo";
import { CUISINE_BY_KEY } from "@/lib/cuisines";
import {
  BUDGETS,
  NO_FILTERS,
  applyFilters,
  countFacets,
  countFilters,
  describePlaces,
  filtersToParams,
  type Filters,
} from "@/lib/filters";
import FilterPanel from "./FilterPanel";
import AreaBreakdown from "./AreaBreakdown";
import { breakDownArea, narrow } from "@/lib/areaParts";
import type { Coords } from "@/lib/geo";

type LocationStatus = "idle" | "loading" | "success" | "error";
type SortOption = "recommended" | "rating" | "distance" | "name" | "price";

const PAGE_SIZE = 24;

const SORT_OPTIONS: { value: SortOption; label: string; icon: typeof Sparkles }[] = [
  { value: "recommended", label: "Recommended", icon: Sparkles },
  { value: "distance", label: "Nearest", icon: MapPin },
  { value: "rating", label: "Top rated", icon: Star },
  { value: "price", label: "Lowest price", icon: Wallet },
  { value: "name", label: "A–Z", icon: ArrowDownAZ },
];

const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);

export default function ExploreExperience({
  restaurants,
  error,
  initialCategory = "All",
  initialQuery = "",
  initialFilters = NO_FILTERS,
  initialSort = null,
  initialZone = null,
  initialSpot = null,
  showMeOnArrival = false,
}: {
  restaurants: Restaurant[];
  error: string | null;
  initialCategory?: string;
  initialQuery?: string;
  initialFilters?: Filters;
  initialSort?: string | null;
  initialZone?: string | null;
  initialSpot?: string | null;
  /** Arrived from a "See more" map button: go to the visitor and show the map. */
  showMeOnArrival?: boolean;
}) {
  const [userLocation, setUserLocation] = useState<Coords | null>(null);
  const [locateTick, setLocateTick] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  // Set when "Use my location" moved someone off an area they weren't in, so they can go back.
  const [leftArea, setLeftArea] = useState<{ area: string; query: string; filters: Filters } | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [categoryOverride, setCategoryOverride] = useState<string | null>(null);
  const category = categoryOverride ?? initialCategory;
  const [query, setQuery] = useState(initialQuery);
  // Null until the visitor picks a sort tile; until then the search words decide.
  const [sortChoice, setSortChoice] = useState<SortOption | null>(
    SORT_VALUES.includes(initialSort as SortOption) ? (initialSort as SortOption) : null,
  );
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [panelOpen, setPanelOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const asked = useMemo(() => parseSearch(query, restaurants), [query, restaurants]);
  const sortBy: SortOption =
    sortChoice ?? (asked.best ? "rating" : asked.near && userLocation ? "distance" : "recommended");

  const search = useSearchSuggestions({ query, restaurants, onSearch: runSuggestedSearch });

  // What each place offers, worked out once. Filters, their counts and the
  // results all read from this.
  const traits = useMemo(() => describePlaces(restaurants), [restaurants]);

  // Everything the quick chips and the search box allow; the filter panel narrows this further.
  const base = useMemo(() => {
    const list = category === "All" ? restaurants : restaurants.filter((r) => restaurantMatchesCategory(r, category));
    return filterBySearch(list, query, asked);
  }, [restaurants, category, query, asked]);

  const counts = useMemo(() => countFacets(base, traits, filters), [base, traits, filters]);
  const matched = useMemo(() => applyFilters(base, traits, filters), [base, traits, filters]);
  const filterCount = countFilters(filters);

  // One chosen area (from the filters, or named in the search) can be broken down further.
  const focusArea = filters.areas.length === 1 ? filters.areas[0] : filters.areas.length === 0 && query ? asked.area : null;
  // The picks belong to the area they were made in, so a new area starts fresh.
  const [picked, setPicked] = useState<{ area: string | null; zone: string | null; spot: string | null }>({
    area: initialZone || initialSpot ? focusArea : null,
    zone: initialZone,
    spot: initialSpot,
  });
  const zoneId = picked.area === focusArea ? picked.zone : null;
  const spotId = picked.area === focusArea ? picked.spot : null;
  const parts = useMemo(() => (focusArea ? breakDownArea(focusArea, restaurants, zoneId) : null), [focusArea, restaurants, zoneId]);
  const narrowed = useMemo(
    () => (focusArea ? narrow(focusArea, restaurants, matched, zoneId, spotId) : matched),
    [focusArea, restaurants, matched, zoneId, spotId],
  );
  const pickedNames = parts
    ? [parts.zones.find((p) => p.id === zoneId)?.label, [...parts.sides, ...parts.roads].find((p) => p.id === spotId)?.label].filter(Boolean)
    : [];
  const mapFocus = useMemo(
    () => (focusArea ? { key: `${focusArea}|${zoneId}|${spotId}`, tight: !!(zoneId || spotId) || /\d$/.test(focusArea) } : null),
    [focusArea, zoneId, spotId],
  );

  const filtered = useMemo(() => {
    const sorted = [...narrowed];

    // Places without a trustworthy pin sort after everything with a real distance.
    const away = (r: Restaurant) =>
      userLocation && r.latitude !== null && r.longitude !== null && !r.rough_pin
        ? distanceKm(userLocation, { lat: r.latitude, lng: r.longitude })
        : Number.MAX_VALUE;

    // Distance then rating is the order everywhere; see lib/ranking.
    const usual = comparePlaces(userLocation);

    if (sortBy === "rating") {
      sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || usual(a, b));
    } else if (sortBy === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "price") {
      // Cheapest band first; places with no price listed go last.
      const band = (r: Restaurant) => (r.price_range ? r.price_range.length : 9);
      sorted.sort((a, b) => band(a) - band(b) || usual(a, b));
    } else if (sortBy === "distance" && userLocation) {
      sorted.sort((a, b) => away(a) - away(b) || usual(a, b));
    } else {
      sorted.sort(usual);
    }

    return sorted;
  }, [narrowed, userLocation, sortBy]);

  const ratedCount = filtered.filter((r) => r.rating).length;
  // A sponsored card is only offered when its restaurant is among the results.
  const resultIds = useMemo(() => new Set(filtered.map((r) => r.id)), [filtered]);

  // One removable chip per choice that's switched on.
  const activeChips: { id: string; label: string; remove: () => void }[] = [
    ...filters.cuisines.map((k) => ({
      id: `cuisine-${k}`,
      label: `${CUISINE_BY_KEY.get(k)?.emoji ?? ""} ${CUISINE_BY_KEY.get(k)?.label ?? k}`.trim(),
      remove: () => changeFilters({ ...filters, cuisines: filters.cuisines.filter((v) => v !== k) }),
    })),
    ...filters.cities.map((c) => ({ id: `city-${c}`, label: c, remove: () => changeFilters({ ...filters, cities: filters.cities.filter((v) => v !== c) }) })),
    ...filters.areas.map((a) => ({ id: `area-${a}`, label: a, remove: () => changeFilters({ ...filters, areas: filters.areas.filter((v) => v !== a) }) })),
    ...filters.budgets.map((b) => ({
      id: `budget-${b}`,
      label: `${BUDGETS.find((x) => x.value === b)?.label ?? b} prices`,
      remove: () => changeFilters({ ...filters, budgets: filters.budgets.filter((v) => v !== b) }),
    })),
    ...(filters.open ? [{ id: "open", label: "Open now", remove: () => changeFilters({ ...filters, open: false }) }] : []),
    ...(filters.offers ? [{ id: "offers", label: "Has an offer", remove: () => changeFilters({ ...filters, offers: false }) }] : []),
    ...(filters.rooftop ? [{ id: "rooftop", label: "Rooftop", remove: () => changeFilters({ ...filters, rooftop: false }) }] : []),
    ...(filters.rated ? [{ id: "rated", label: "Rated only", remove: () => changeFilters({ ...filters, rated: false }) }] : []),
  ];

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

  function changeFilters(next: Filters) {
    setLeftArea(null);
    setFilters(next);
    setVisibleCount(PAGE_SIZE);
  }

  // Keep the page address in step with the search and filters, so a link or the
  // back button brings the same results back.
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category !== "All") params.set("category", category);
    for (const [key, value] of Object.entries(filtersToParams(filters))) params.set(key, value);
    if (sortChoice) params.set("sort", sortChoice);
    if (zoneId) params.set("zone", zoneId);
    if (spotId) params.set("spot", spotId);
    const text = params.toString();
    window.history.replaceState(window.history.state, "", text ? `?${text}` : window.location.pathname);
  }, [query, category, filters, sortChoice, zoneId, spotId]);

  function handleQueryChange(value: string) {
    setLeftArea(null);
    setQuery(value);
    setSortChoice(null);
    setVisibleCount(PAGE_SIZE);
  }

  // A suggestion is a complete search, so it replaces any filter chip too.
  function runSuggestedSearch(value: string) {
    handleQueryChange(value);
    setCategoryOverride("All");
    setFilters(NO_FILTERS);
  }

  /** `showMe` is true for the location button, which means "show me what's around". */
  function handleUseMyLocation(showMe = false) {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      return;
    }
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocationStatus("success");
        setLocateTick((tick) => tick + 1);
        shareLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        // Bring the map into view so the move is seen.
        mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        // Away from the chosen area, keeping it would leave an empty map around them.
        const here = { lat: position.coords.latitude, lng: position.coords.longitude };
        const inReach = narrowed.some(
          (r) => r.latitude !== null && r.longitude !== null && distanceKm(here, { lat: r.latitude, lng: r.longitude }) <= 1.5,
        );
        const somethingNear = restaurants.some(
          (r) => r.latitude !== null && r.longitude !== null && distanceKm(here, { lat: r.latitude, lng: r.longitude }) <= 1.5,
        );
        if (showMe && focusArea && !inReach && somethingNear) {
          setLeftArea({ area: focusArea, query, filters });
          if (asked.area) setQuery("");
          setFilters((current) => ({ ...current, areas: [] }));
          setVisibleCount(PAGE_SIZE);
        }
      },
      () => setLocationStatus("error"),
      { timeout: 10000 },
    );
  }

  // The map opens around the visitor. Someone looking up a particular area or
  // search isn't asked; anyone who says no sees no error, just the city.
  const browsingAround = !initialQuery && initialFilters.areas.length === 0;
  useEffect(() => {
    const found = (location: Coords) => {
      setUserLocation(location);
      setLocationStatus("success");
    };
    const stopWatching = watchGrantedLocation(found);
    const stopAsking = browsingAround && !showMeOnArrival ? askLocationQuietly(found) : undefined;
    return () => {
      stopWatching();
      stopAsking?.();
    };
  }, [browsingAround, showMeOnArrival]);

  useEffect(() => {
    if (!showMeOnArrival) return;
    const timer = setTimeout(() => handleUseMyLocation(true));
    return () => clearTimeout(timer);
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMeOnArrival]);

  return (
    <div className="flex flex-1 flex-col">
      {/* Sticky top bar: the primary, always-visible way to narrow results */}
      <div className="sticky top-[57px] z-30 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <button
            type="button"
            onClick={() => handleUseMyLocation(true)}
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
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            aria-haspopup="dialog"
            aria-label={filterCount ? `Filters, ${filterCount} on` : "Filters"}
            className={`relative flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border-2 px-3 text-sm font-bold transition-transform active:scale-95 sm:px-4 ${
              filterCount ? "border-primary bg-primary text-primary-foreground" : "border-primary text-primary hover:bg-primary/10"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
            {filterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-extrabold text-primary">
                {filterCount}
              </span>
            )}
          </button>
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
        <AdSlotList slot="explore_top" wrapperClassName="mt-4" />

        {leftArea && (
          <p role="status" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground">
            Showing places near you instead of {leftArea.area}.
            <button
              type="button"
              onClick={() => {
                setQuery(leftArea.query);
                setFilters(leftArea.filters);
                setLeftArea(null);
              }}
              className="font-extrabold underline"
            >
              Back to {leftArea.area}
            </button>
          </p>
        )}

        {focusArea && parts && (
          <AreaBreakdown
            area={focusArea}
            parts={parts}
            results={matched}
            zoneId={zoneId}
            spotId={spotId}
            // A road or side picked in one part may not exist in another.
            onZone={(id) => {
              setPicked({ area: focusArea, zone: id, spot: null });
              setVisibleCount(PAGE_SIZE);
            }}
            onSpot={(id) => {
              setPicked({ area: focusArea, zone: zoneId, spot: id });
              setVisibleCount(PAGE_SIZE);
            }}
          />
        )}

        {/* Map — comes right after the search bar so you can see what's around
            before scrolling into the list. Still lazy-mounted so the Leaflet
            chunk and marker icons don't load until this section is reached. */}
        <div ref={mapRef} className="mt-4 scroll-mt-40">
          <LazyMount
            placeholder={
              <div className="flex h-96 items-center justify-center rounded-2xl bg-muted/60 text-sm text-muted-foreground sm:h-[460px]">
                Loading map…
              </div>
            }
          >
            <RestaurantMap
              restaurants={filtered}
              userLocation={userLocation}
              focus={mapFocus}
              locateTick={locateTick}
              mapHeightClass="h-96 sm:h-[460px]"
            />
          </LazyMount>
        </div>

        <MeetupsStrip />

        {/* Results — browse and pick a restaurant to reserve */}
        <div className="mt-6">
          <h2 className="text-lg font-bold text-foreground">
            {filtered.length} restaurant{filtered.length === 1 ? "" : "s"}
            {category !== "All" ? ` · ${categories.find((c) => c.key === category)?.label ?? category}` : ""}
            {pickedNames.length > 0 ? ` · ${pickedNames.join(", ")}` : ""}
          </h2>

          {filterCount > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-2" aria-label="Filters in use">
              {activeChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={chip.remove}
                  aria-label={`Remove filter: ${chip.label}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 py-1 pl-3 pr-2 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {chip.label}
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => changeFilters(NO_FILTERS)}
                className="px-1 text-xs font-bold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}

          {query && asked.best && filtered.length > 0 && (
            <p role="status" className="mt-2 rounded-xl bg-brand-sunny/15 px-3 py-2 text-sm text-foreground">
              {ratedCount === 0
                ? "None of these places has a rating yet, so there's no “best” to show. They're listed A–Z."
                : ratedCount === filtered.length
                  ? "Highest rated first."
                  : `Highest rated first. Only ${ratedCount} of these ${filtered.length} places ${ratedCount === 1 ? "has" : "have"} a rating so far.`}
            </p>
          )}
          {((query && asked.budgets.length > 0) || filters.budgets.length > 0) && (
            <p role="status" className="mt-2 text-xs text-muted-foreground">
              Showing {[...new Set([...(query ? asked.budgets : []), ...filters.budgets])].map((b) => BUDGETS.find((x) => x.value === b)?.label ?? b).join(" or ").toLowerCase()} places, by the price band each lists. Places with no price listed are left out.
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
            <>
              <EmptyState
                mascot="search"
                title={
                  filterCount > 0
                    ? "No restaurants match all of these filters"
                    : query
                      ? `No matches for "${query}"`
                      : "No restaurants match this filter"
                }
                description={
                  filterCount > 0
                    ? "Try removing one, or clear them all."
                    : query
                      ? "Try a different search term or category."
                      : "Try a different category."
                }
              />
              {filterCount > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeFilters(NO_FILTERS)}
                    className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
                  >
                    Clear filters
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelOpen(true)}
                    className="rounded-full border-2 border-primary px-5 py-2 text-sm font-bold text-primary hover:bg-primary/10"
                  >
                    Change filters
                  </button>
                </div>
              )}
            </>
          )}
          {filtered.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.slice(0, visibleCount).map((restaurant, i) => (
                  <Fragment key={restaurant.id}>
                    <RestaurantCard restaurant={restaurant} distanceKm={getDistance(restaurant)} />
                    {i === 2 && <AdSlotList slot="restaurant_card" among={resultIds} />}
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

        <AdSlotList slot="sidebar" wrapperClassName="mt-6" />
      </div>

      {panelOpen && (
        <FilterPanel
          filters={filters}
          onChange={changeFilters}
          counts={counts}
          resultCount={narrowed.length}
          totalPlaces={base.length}
          onClose={() => setPanelOpen(false)}
        />
      )}
    </div>
  );
}
