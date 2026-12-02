// The Explore page's filter panel: what can be filtered, how a filter set is
// saved in the page address, and how many places each choice would show.
import { CUISINES, cuisinesOf, isRooftop } from "./cuisines";
import { districtWithin } from "./areas";
import { openNow } from "./openingHours";
import { areaNames, inArea, type Searchable } from "./search";

export type Budget = "৳" | "৳৳" | "৳৳৳";

export const BUDGETS: { value: Budget; label: string; hint: string; param: string }[] = [
  { value: "৳", label: "Budget", hint: "Easy on the wallet", param: "1" },
  { value: "৳৳", label: "Mid-range", hint: "A proper meal out", param: "2" },
  { value: "৳৳৳", label: "Premium", hint: "A special occasion", param: "3" },
];

export type Filters = {
  cuisines: string[];
  cities: string[];
  areas: string[];
  budgets: Budget[];
  open: boolean;
  offers: boolean;
  rooftop: boolean;
  rated: boolean;
};

export const NO_FILTERS: Filters = {
  cuisines: [],
  cities: [],
  areas: [],
  budgets: [],
  open: false,
  offers: false,
  rooftop: false,
  rated: false,
};

/** How many separate choices are switched on. */
export function countFilters(f: Filters): number {
  return (
    f.cuisines.length +
    f.cities.length +
    f.areas.length +
    f.budgets.length +
    [f.open, f.offers, f.rooftop, f.rated].filter(Boolean).length
  );
}

// ─────────────────────────── in the page address ───────────────────────────

const list = (value: string | string[] | undefined): string[] =>
  (Array.isArray(value) ? value.join(",") : (value ?? ""))
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

type Params = Record<string, string | string[] | undefined>;

export function filtersFromParams(params: Params): Filters {
  const cuisineKeys = new Set(CUISINES.map((c) => c.key));
  return {
    cuisines: list(params.cuisine).filter((k) => cuisineKeys.has(k)),
    cities: list(params.city),
    areas: list(params.area),
    budgets: list(params.budget).flatMap((p) => BUDGETS.filter((b) => b.param === p).map((b) => b.value)),
    open: params.open === "1",
    offers: params.offers === "1",
    rooftop: params.rooftop === "1",
    rated: params.rated === "1",
  };
}

export function filtersToParams(f: Filters): Record<string, string> {
  const out: Record<string, string> = {};
  if (f.cuisines.length) out.cuisine = f.cuisines.join(",");
  if (f.cities.length) out.city = f.cities.join(",");
  if (f.areas.length) out.area = f.areas.join(",");
  if (f.budgets.length) out.budget = f.budgets.map((v) => BUDGETS.find((b) => b.value === v)!.param).join(",");
  if (f.open) out.open = "1";
  if (f.offers) out.offers = "1";
  if (f.rooftop) out.rooftop = "1";
  if (f.rated) out.rated = "1";
  return out;
}

// ─────────────────────────── what each place offers ───────────────────────────

export type FacetItem = Searchable & { latitude: number | null; longitude: number | null };

export type Traits = {
  cuisines: string[];
  city: string | null;
  areaLabels: string[];
  budget: Budget | null;
  open: boolean;
  offer: boolean;
  rooftop: boolean;
  rated: boolean;
};

const CITY_RADIUS_KM = 45;

const baseOf = (area: string) => area.replace(/\s+\d+$/, "").trim();

/** The area names a place counts under: "Gulshan 2" is also in "Gulshan". */
function areaLabelsOf(item: Searchable, named: string[]): string[] {
  const own = item.area?.trim();
  if (!own) return [];
  const labels = new Set([own, baseOf(own)]);
  // Same rule as search, so "Banani" counts "Banani DOHS" and "Gulshan 2" finds
  // places filed as plain "Gulshan" whose address says Gulshan 2.
  const first = own.split(" ")[0].toLowerCase();
  for (const label of named) {
    if (!labels.has(label) && label.toLowerCase().startsWith(first) && inArea(item, label)) labels.add(label);
  }
  return [...labels];
}

export function describePlaces(items: FacetItem[]): Map<string, Traits> {
  const named = areaNames(items);

  // A place with no map position takes the city most of its neighbours are in.
  const votes = new Map<string, Map<string, number>>();
  const cityOfPlace = new Map<string, string | null>();
  for (const item of items) {
    const city =
      item.latitude != null && item.longitude != null
        ? districtWithin({ lat: item.latitude, lng: item.longitude }, CITY_RADIUS_KM)
        : null;
    cityOfPlace.set(item.id, city);
    if (city && item.area) {
      const tally = votes.get(item.area) ?? new Map<string, number>();
      tally.set(city, (tally.get(city) ?? 0) + 1);
      votes.set(item.area, tally);
    }
  }
  const cityOfArea = (area: string | null) => {
    const tally = area ? votes.get(area) : undefined;
    return tally ? [...tally.entries()].sort((a, b) => b[1] - a[1])[0][0] : null;
  };

  const traits = new Map<string, Traits>();
  for (const item of items) {
    traits.set(item.id, {
      cuisines: cuisinesOf(item),
      city: cityOfPlace.get(item.id) ?? cityOfArea(item.area),
      areaLabels: areaLabelsOf(item, named),
      budget: (item.price_range as Budget | null) || null,
      open: openNow(item.opening_hours ?? null, item.is_open) === true,
      offer: !!item.offer,
      rooftop: isRooftop(item),
      rated: (item.rating ?? 0) > 0,
    });
  }
  return traits;
}

// ─────────────────────────────── filtering ───────────────────────────────

type Group = "cuisines" | "cities" | "areas" | "budgets" | "open" | "offers" | "rooftop" | "rated";

function passes(t: Traits, f: Filters, skip?: Group): boolean {
  if (skip !== "cuisines" && f.cuisines.length && !t.cuisines.some((c) => f.cuisines.includes(c))) return false;
  if (skip !== "cities" && f.cities.length && !(t.city && f.cities.includes(t.city))) return false;
  if (skip !== "areas" && f.areas.length && !t.areaLabels.some((a) => f.areas.includes(a))) return false;
  if (skip !== "budgets" && f.budgets.length && !(t.budget && f.budgets.includes(t.budget))) return false;
  if (skip !== "open" && f.open && !t.open) return false;
  if (skip !== "offers" && f.offers && !t.offer) return false;
  if (skip !== "rooftop" && f.rooftop && !t.rooftop) return false;
  if (skip !== "rated" && f.rated && !t.rated) return false;
  return true;
}

export function applyFilters<T extends FacetItem>(items: T[], traits: Map<string, Traits>, f: Filters): T[] {
  return countFilters(f) === 0 ? items : items.filter((item) => passes(traits.get(item.id)!, f));
}

export type FacetCounts = {
  cuisines: Map<string, number>;
  cities: Map<string, number>;
  areas: Map<string, number>;
  budgets: Map<string, number>;
  noPrice: number;
  open: number;
  offers: number;
  rooftop: number;
  rated: number;
};

/**
 * How many places match each choice on its own, together with the other groups
 * of filters. A group is counted without itself, so picking "Thai" doesn't
 * make "Chinese" read zero. (Ticking a second choice in the same group adds
 * to the results, so these are not the new total.)
 */
export function countFacets(items: FacetItem[], traits: Map<string, Traits>, f: Filters): FacetCounts {
  const out: FacetCounts = {
    cuisines: new Map(),
    cities: new Map(),
    areas: new Map(),
    budgets: new Map(),
    noPrice: 0,
    open: 0,
    offers: 0,
    rooftop: 0,
    rated: 0,
  };
  const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

  for (const item of items) {
    const t = traits.get(item.id)!;
    if (passes(t, f, "cuisines")) t.cuisines.forEach((c) => bump(out.cuisines, c));
    if (passes(t, f, "cities") && t.city) bump(out.cities, t.city);
    if (passes(t, f, "areas")) t.areaLabels.forEach((a) => bump(out.areas, a));
    if (passes(t, f, "budgets")) {
      if (t.budget) bump(out.budgets, t.budget);
      else out.noPrice++;
    }
    if (passes(t, f, "open") && t.open) out.open++;
    if (passes(t, f, "offers") && t.offer) out.offers++;
    if (passes(t, f, "rooftop") && t.rooftop) out.rooftop++;
    if (passes(t, f, "rated") && t.rated) out.rated++;
  }
  return out;
}

/** Areas biggest first, each followed by its numbered parts ("Gulshan", "Gulshan 1", "Gulshan 2"). */
export function orderAreas(
  counts: Map<string, number>,
  selected: string[],
): { label: string; count: number; indent: boolean }[] {
  const labels = new Set([...counts.keys(), ...selected]);
  const parents = [...labels].filter((l) => baseOf(l) === l || !labels.has(baseOf(l)));
  parents.sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b));
  return parents.flatMap((p) => [
    { label: p, count: counts.get(p) ?? 0, indent: false },
    ...[...labels]
      .filter((l) => l !== p && baseOf(l) === p)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((l) => ({ label: l, count: counts.get(l) ?? 0, indent: true })),
  ]);
}
