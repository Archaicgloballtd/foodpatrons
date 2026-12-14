// Understands searches like "thai in Gulshan" or "Gulshan best rated", and
// builds the suggestions shown while typing. The suggestion list and the
// Explore results both read a search the same way, so the counts always agree.
import { restaurantMatchesCategory } from "./categories";
import { CUISINES, CUISINE_BY_KEY, cuisinesOf, isRooftop } from "./cuisines";
import { comparePlaces } from "./ranking";
import type { Restaurant } from "./restaurants";
import type { Coords } from "./geo";

export type Searchable = Pick<
  Restaurant,
  | "id"
  | "name"
  | "cuisine"
  | "area"
  | "address"
  | "description"
  | "rating"
  | "price_range"
  | "tags"
  | "offer"
  | "is_open"
  | "opening_hours"
  | "latitude"
  | "longitude"
  | "rough_pin"
>;

/** Lower case, no punctuation, and "gulshan2" read as "gulshan 2". */
export function normalize(text: string | null | undefined): string {
  return (text ?? "")
    .toLowerCase()
    .replace(/é/g, "e")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/[^a-z0-9ঀ-৿]+/g, " ")
    .trim();
}

/** Whole words only, so "top" doesn't match inside "stop". */
function has(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

function remove(text: string, phrase: string): string {
  return ` ${text} `.replace(` ${phrase} `, " ").trim();
}

// ───────────────────────── what a search can ask for ─────────────────────────

const BEST = ["best rated", "top rated", "highest rated", "best", "top", "rated"];
const NEAR = ["near me", "nearby"];
const OPEN = ["open now"];
const FILLER = ["in", "at", "the", "near", "around", "restaurants", "restaurant", "places", "place", "food", "foods", "and", "by", "cuisine", "cuisines", "type", "types"];

/** The three price bands, and the words that ask for each. */
const BUDGET_WORDS: { value: string; words: string[] }[] = [
  { value: "৳", words: ["budget friendly", "low price", "affordable", "inexpensive", "budget", "cheap"] },
  { value: "৳৳", words: ["mid range", "midrange", "moderately priced", "moderate"] },
  { value: "৳৳৳", words: ["premium", "expensive", "luxury", "upscale", "high end"] },
];

/** Every phrase that names a cuisine (or "rooftop"), longest first so "pan asian" wins over "asian". */
const PHRASES: { phrase: string; key: string }[] = [
  ...CUISINES.flatMap((c) => [...new Set([...c.words, normalize(c.label)])].map((phrase) => ({ phrase, key: c.key }))),
  ...["rooftops", "rooftop", "roof top"].map((phrase) => ({ phrase, key: "rooftop" })),
].sort((a, b) => b.phrase.length - a.phrase.length);

// ───────────────────────────────── areas ─────────────────────────────────

/** "Gulshan 2" → "Gulshan". */
function baseArea(area: string): string {
  return area.replace(/\s+\d+$/, "").trim();
}

/** Every area name in the listings, including the un-numbered "Gulshan". */
export function areaNames(items: Searchable[]): string[] {
  const names = new Map<string, string>();
  for (const item of items) {
    const area = item.area?.trim();
    if (!area) continue;
    for (const name of [area, baseArea(area)]) {
      if (!names.has(normalize(name))) names.set(normalize(name), name);
    }
  }
  return [...names.values()];
}

/** Is this place in that area? "Gulshan" includes Gulshan 1 and 2. */
export function inArea(item: Searchable, area: string): boolean {
  const want = normalize(area);
  const have = normalize(item.area);
  if (have === want) return true;
  const numbered = want.match(/^(.*) (\d+)$/);
  if (!numbered) return have.startsWith(`${want} `);
  // Some places are filed under plain "Gulshan" while the address says which.
  if (have !== numbered[1]) return false;
  const address = normalize(item.address);
  return has(address, want) || has(address, `${numbered[1]} circle ${numbered[2]}`);
}

/** True when two words differ by at most one added, dropped or changed letter. */
function oneTypoApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return a === b;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restA = a.slice(i + (a.length >= b.length ? 1 : 0));
  const restB = b.slice(i + (b.length >= a.length ? 1 : 0));
  return restA === restB;
}

// ──────────────────────────────── parsing ────────────────────────────────

export type ParsedSearch = {
  area: string | null;
  /** Cuisine group keys; a place in any of them matches. */
  cuisines: string[];
  rooftop: boolean;
  best: boolean;
  /** Price bands asked for ("৳", "৳৳", "৳৳৳"); empty when none. */
  budgets: string[];
  near: boolean;
  openNow: boolean;
  /** Whatever is left over, matched as ordinary text. */
  words: string[];
};

export function parseSearch(query: string, items: Searchable[]): ParsedSearch {
  let rest = normalize(query);
  const take = (phrases: string[]) => {
    const found = phrases.find((p) => has(rest, p));
    if (found) rest = remove(rest, found);
    return !!found;
  };

  const openNow = take(OPEN);
  const near = take(NEAR);
  const best = take(BEST);
  const budgets = BUDGET_WORDS.filter((b) => take(b.words)).map((b) => b.value);

  // The longest area name wins, so "Gulshan 2" beats "Gulshan".
  const areas = areaNames(items).sort((a, b) => normalize(b).length - normalize(a).length);
  let area = areas.find((a) => has(rest, normalize(a))) ?? null;
  if (area) rest = remove(rest, normalize(area));

  const cuisines: string[] = [];
  let rooftop = false;
  for (const { phrase, key } of PHRASES) {
    if (!has(rest, phrase)) continue;
    rest = remove(rest, phrase);
    if (key === "rooftop") rooftop = true;
    else if (!cuisines.includes(key)) cuisines.push(key);
  }

  let words = rest.split(" ").filter((w) => w && !FILLER.includes(w));

  // A misspelt area ("gulsan"), but only for a word that matches nothing as written.
  if (!area) {
    const known = items.map((i) => normalize(`${i.name} ${i.cuisine ?? ""}`)).join(" ");
    for (const word of words) {
      if (word.length < 5 || known.includes(word)) continue;
      const guess = areas.find((a) => !a.includes(" ") && oneTypoApart(word, normalize(a)));
      if (guess) {
        area = guess;
        words = words.filter((w) => w !== word);
        break;
      }
    }
  }

  return { area, cuisines, rooftop, best, budgets, near, openNow, words };
}

// ──────────────────────────────── filtering ──────────────────────────────

function haystack(item: Searchable): string {
  return normalize(`${item.name} ${item.cuisine ?? ""} ${item.area ?? ""} ${item.address ?? ""}`);
}

function matches(item: Searchable, search: ParsedSearch): boolean {
  if (search.area && !inArea(item, search.area)) return false;
  if (search.cuisines.length && !cuisinesOf(item).some((k) => search.cuisines.includes(k))) return false;
  if (search.rooftop && !isRooftop(item)) return false;
  if (search.budgets.length && !search.budgets.includes(item.price_range ?? "")) return false;
  if (search.openNow && !restaurantMatchesCategory(item, "open-now")) return false;
  const text = haystack(item);
  return search.words.every((word) => text.includes(word));
}

export function filterBySearch<T extends Searchable>(items: T[], query: string, parsed = parseSearch(query, items)): T[] {
  const raw = normalize(query);
  if (!raw) return items;
  // A name containing exactly what was typed always counts, so a place called
  // "Open Kitchen" isn't lost to the word "open".
  return items.filter((item) => matches(item, parsed) || normalize(item.name).includes(raw));
}

/** Rated places first, highest on top; the rest A–Z. */
export function byRating(a: Searchable, b: Searchable): number {
  return (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name);
}

// ─────────────────────────────── suggestions ─────────────────────────────

export type Suggestion =
  | {
      kind: "search";
      icon: "area" | "best" | "cuisine" | "budget" | "text";
      /** Shown instead of the icon, e.g. a food emoji. */
      emoji?: string;
      /** The heading the suggestion sits under. */
      group: string;
      label: string;
      detail: string;
      query: string;
    }
  | { kind: "place"; group: string; id: string; label: string; detail: string; /** Set on a paid suggestion. */ adId?: string };

function count(n: number): string {
  return `${n} place${n === 1 ? "" : "s"}`;
}

const ASKS = {
  cuisine: /^(by )?(cuisines?|food types?|types?)$/,
  area: /^(by )?(areas?|locations?|neighbou?rhoods?)$/,
  budget: /^(by )?(budgets?|prices?)$/,
};
const asks = (kind: keyof typeof ASKS, raw: string, whole: string) =>
  ASKS[kind].test(raw) || (raw.length >= 3 && whole.startsWith(raw));

export function buildSuggestions(items: Searchable[], query: string, here: Coords | null = null): Suggestion[] {
  const raw = normalize(query);
  const areas = areaNames(items);
  const found: Suggestion[] = [];
  const seen = new Set<string>();

  function add(group: string, icon: "area" | "cuisine" | "budget" | "text", label: string, emoji?: string) {
    const total = filterBySearch(items, label).length;
    if (total === 0 || seen.has(normalize(label))) return;
    seen.add(normalize(label));
    found.push({ kind: "search", group, icon, emoji, label, detail: count(total), query: label });
  }

  // "Best rated" stays on offer where nothing is rated yet, and says so,
  // rather than presenting an unrated list as a ranking.
  function addBest(label: string) {
    const results = filterBySearch(items, label);
    if (results.length === 0 || seen.has(normalize(label))) return;
    seen.add(normalize(label));
    const rated = results.filter((r) => r.rating).length;
    found.push({
      kind: "search",
      group: "Rating",
      icon: "best",
      label,
      detail: rated ? `${rated} rated` : "No ratings there yet",
      query: label,
    });
  }

  const cuisineName = (key: string) => CUISINE_BY_KEY.get(key)!;

  /** Biggest first. Numbered areas are folded into their parent. */
  const busiest = (among: Searchable[]) =>
    areas
      .filter((a) => baseArea(a) === a)
      .map((a) => ({ area: a, total: among.filter((r) => inArea(r, a)).length }))
      .filter((a) => a.total > 0)
      .sort((a, b) => b.total - a.total)
      .map((a) => a.area);

  const topCuisines = (among: Searchable[]) =>
    CUISINES.map((c) => ({ c, total: among.filter((r) => cuisinesOf(r).includes(c.key)).length }))
      .filter((x) => x.total > 0)
      .sort((a, b) => b.total - a.total)
      .map((x) => x.c);

  const addCuisines = (group: string, among: Searchable[], limit: number, suffix = "") =>
    topCuisines(among)
      .slice(0, limit)
      .forEach((c) => add(group, "cuisine", `${c.label}${suffix}`, c.emoji));

  if (!raw) {
    addCuisines("By cuisine", items, 8);
    for (const area of busiest(items).slice(0, 4)) add("Popular areas", "area", area);
    for (const area of busiest(items.filter((r) => r.rating)).slice(0, 1)) addBest(`Best rated in ${area}`);
    add("Price", "budget", "Budget-friendly");
    return found;
  }

  // Ask for a whole list: "cuisine", "area", "budget".
  if (asks("cuisine", raw, "cuisines")) {
    addCuisines("Cuisine", items, 12);
    return found;
  }
  if (asks("area", raw, "locations") || asks("area", raw, "areas")) {
    for (const area of busiest(items).slice(0, 8)) add("Area", "area", area);
    return found;
  }
  if (asks("budget", raw, "budget") || asks("budget", raw, "prices")) {
    add("Price", "budget", "Budget-friendly");
    add("Price", "budget", "Mid-range");
    add("Price", "budget", "Premium");
    return found;
  }

  const parsed = parseSearch(query, items);
  let area = parsed.area;
  let cuisineKeys = [...parsed.cuisines];

  // Half-typed words: "gul" → Gulshan, "ban" → Banani and Bangladeshi, "chi" → Chinese.
  const tail = parsed.words[parsed.words.length - 1];
  let partial: string[] = [];
  if (tail && tail.length >= 2) {
    area ??= areas.filter((a) => normalize(a).startsWith(tail)).sort((a, b) => a.length - b.length)[0] ?? null;
    if (tail.length >= 3 && cuisineKeys.length === 0) {
      partial = [...new Set(PHRASES.filter((p) => p.key !== "rooftop" && p.phrase.startsWith(tail)).map((p) => p.key))].slice(0, 3);
    }
  }
  if (cuisineKeys.length === 0 && !area) cuisineKeys = partial;

  const best = parsed.best;
  const priced = (suffix = "") => {
    const labels: Record<string, string> = { "৳": "Budget-friendly", "৳৳": "Mid-range", "৳৳৳": "Premium" };
    for (const band of parsed.budgets) add("Price", "budget", `${labels[band]}${suffix}`);
  };

  if (area) {
    const numbered = areas.filter((a) => a !== area && baseArea(a) === area).sort();
    const where = [area, ...numbered];
    if (cuisineKeys.length) {
      const c = cuisineName(cuisineKeys[0]);
      for (const a of where) add("Cuisine", "cuisine", `${c.label} in ${a}`, c.emoji);
      addBest(`Best rated ${c.label.toLowerCase()} in ${area}`);
      priced(` ${c.label.toLowerCase()} in ${area}`);
    } else {
      priced(` in ${area}`);
      if (best) addBest(`Best rated in ${area}`);
      add("Area", "area", area);
      for (const a of numbered) add("Area", "area", a);
      addBest(`Best rated in ${area}`);
      if (best) for (const a of numbered) addBest(`Best rated in ${a}`);
      addCuisines("Cuisine", items.filter((r) => inArea(r, area)), 4, ` in ${area}`);
      add("Price", "budget", `Budget-friendly in ${area}`);
    }
    // Typing "ban" could mean Banani or Bangladeshi: offer both.
    for (const key of partial.slice(0, 2)) add("Cuisine", "cuisine", cuisineName(key).label, cuisineName(key).emoji);
  } else if (cuisineKeys.length) {
    for (const key of cuisineKeys.slice(0, 3)) {
      const c = cuisineName(key);
      add("Cuisine", "cuisine", c.label, c.emoji);
    }
    const c = cuisineName(cuisineKeys[0]);
    const serving = items.filter((r) => cuisinesOf(r).includes(c.key));
    for (const a of busiest(serving).slice(0, 4)) add("Area", "area", `${c.label} in ${a}`);
    addBest(`Best rated ${c.label.toLowerCase()}`);
    priced(` ${c.label.toLowerCase()}`);
  } else if (best || "best rated".startsWith(raw) || "top rated".startsWith(raw)) {
    addBest("Best rated");
    const withRatings = busiest(items.filter((r) => r.rating));
    for (const a of [...withRatings, ...busiest(items).filter((a) => !withRatings.includes(a))].slice(0, 4)) {
      addBest(`Best rated in ${a}`);
    }
  } else if (parsed.budgets.length) {
    priced();
    for (const band of parsed.budgets.slice(0, 1)) {
      const label = { "৳": "Budget-friendly", "৳৳": "Mid-range", "৳৳৳": "Premium" }[band]!;
      for (const a of busiest(items.filter((r) => r.price_range === band)).slice(0, 4)) add("Price", "budget", `${label} in ${a}`);
    }
  }

  // Names that start with what was typed, then by distance and rating.
  const usual = comparePlaces(here);
  const names: Suggestion[] = items
    .filter((r) => normalize(r.name).includes(raw))
    .sort(
      (a, b) =>
        Number(!normalize(a.name).startsWith(raw)) - Number(!normalize(b.name).startsWith(raw)) ||
        usual(a, b),
    )
    .slice(0, found.length ? 3 : 6)
    .map((r) => ({ kind: "place", group: "Restaurants", id: r.id, label: r.name, detail: [r.cuisine, r.area].filter(Boolean).join(" · ") }));

  // Anything else ("momo", "kacchi bhai"): offer to show every match.
  if (found.length === 0) add("Search", "text", query.trim());

  return [...found.slice(0, 8), ...names];
}
