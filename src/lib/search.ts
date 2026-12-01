// Understands searches like "pizza in Gulshan" or "Gulshan best rated", and
// builds the suggestions shown while typing. The suggestion list and the
// Explore results both read a search the same way, so the counts always agree.
import { restaurantMatchesCategory } from "./categories";
import type { Restaurant } from "./restaurants";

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

/** Category key → how it's written in a suggestion, and the words that mean it. */
const FOODS: { key: string; label: string; words: string[] }[] = [
  { key: "cafe", label: "Cafes", words: ["cafes", "cafe", "coffee shop", "coffee"] },
  { key: "pizza", label: "Pizza", words: ["pizzas", "pizza", "pizzeria"] },
  { key: "burger", label: "Burgers", words: ["burgers", "burger"] },
  { key: "rice", label: "Biryani & rice", words: ["biryani rice", "rice biryani", "biryani", "biriyani", "rice"] },
  { key: "steak", label: "Steak & grill", words: ["steak grill", "steaks", "steak", "bbq", "barbecue", "grill"] },
  { key: "noodles", label: "Noodles", words: ["noodles", "noodle"] },
  { key: "seafood", label: "Seafood", words: ["seafood", "sea food"] },
  { key: "dessert", label: "Desserts", words: ["desserts", "dessert", "sweets"] },
  { key: "buffet", label: "Buffets", words: ["buffets", "buffet"] },
  { key: "rooftop", label: "Rooftops", words: ["rooftops", "rooftop", "roof top"] },
];

const BEST = ["best rated", "top rated", "highest rated", "best", "top", "rated"];
const CHEAP = ["budget friendly", "low price", "affordable", "budget", "cheap"];
const NEAR = ["near me", "nearby"];
const OPEN = ["open now"];
const FILLER = ["in", "at", "the", "near", "around", "restaurants", "restaurant", "places", "place", "food", "foods", "and"];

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
  food: string | null;
  best: boolean;
  cheap: boolean;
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
  const cheap = take(CHEAP);

  // The longest area name wins, so "Gulshan 2" beats "Gulshan".
  const areas = areaNames(items).sort((a, b) => normalize(b).length - normalize(a).length);
  let area = areas.find((a) => has(rest, normalize(a))) ?? null;
  if (area) rest = remove(rest, normalize(area));

  let food: string | null = null;
  for (const option of FOODS) {
    if (take(option.words)) {
      food = option.key;
      break;
    }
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

  return { area, food, best, cheap, near, openNow, words };
}

// ──────────────────────────────── filtering ──────────────────────────────

function haystack(item: Searchable): string {
  return normalize(`${item.name} ${item.cuisine ?? ""} ${item.area ?? ""} ${item.address ?? ""}`);
}

function matches(item: Searchable, search: ParsedSearch): boolean {
  if (search.area && !inArea(item, search.area)) return false;
  if (search.food && !restaurantMatchesCategory(item, search.food)) return false;
  if (search.cheap && item.price_range !== "৳") return false;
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
  | { kind: "search"; icon: "area" | "best" | "food" | "budget" | "text"; label: string; detail: string; query: string }
  | { kind: "place"; id: string; label: string; detail: string };

function count(n: number): string {
  return `${n} place${n === 1 ? "" : "s"}`;
}

export function buildSuggestions(items: Searchable[], query: string): Suggestion[] {
  const raw = normalize(query);
  const areas = areaNames(items);
  const found: Suggestion[] = [];
  const seen = new Set<string>();

  function add(icon: "area" | "food" | "budget" | "text", label: string) {
    const total = filterBySearch(items, label).length;
    if (total === 0 || seen.has(normalize(label))) return;
    seen.add(normalize(label));
    found.push({ kind: "search", icon, label, detail: count(total), query: label });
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
      icon: "best",
      label,
      detail: rated ? `${rated} rated` : "No ratings there yet",
      query: label,
    });
  }

  /** Biggest first. Numbered areas are folded into their parent. */
  const busiest = (among: Searchable[]) =>
    areas
      .filter((a) => baseArea(a) === a)
      .map((a) => ({ area: a, total: among.filter((r) => inArea(r, a)).length }))
      .filter((a) => a.total > 0)
      .sort((a, b) => b.total - a.total)
      .map((a) => a.area);

  if (!raw) {
    for (const area of busiest(items).slice(0, 4)) add("area", area);
    const rated = items.filter((r) => r.rating);
    for (const area of busiest(rated).slice(0, 1)) addBest(`Best rated in ${area}`);
    for (const label of ["Cafes", "Biryani & rice", "Pizza"]) add("food", label);
    return found;
  }

  const parsed = parseSearch(query, items);
  let area = parsed.area;
  let partialFood = FOODS.find((f) => f.key === parsed.food) ?? null;

  // Half-typed words: "gul" → Gulshan, "pizza in ban" → Banani, "piz" → Pizza.
  const tail = parsed.words[parsed.words.length - 1];
  if (tail && tail.length >= 2) {
    area ??=
      areas
        .filter((a) => normalize(a).startsWith(tail))
        .sort((a, b) => a.length - b.length)[0] ?? null;
    if (!area && tail.length >= 3) partialFood ??= FOODS.find((f) => f.words.some((w) => w.startsWith(tail))) ?? null;
  }

  if (area) {
    const numbered = areas.filter((a) => a !== area && baseArea(a) === area).sort();
    if (partialFood) {
      for (const a of [area, ...numbered]) add("food", `${partialFood.label} in ${a}`);
      addBest(`Best rated ${partialFood.label.toLowerCase()} in ${area}`);
    } else {
      if (parsed.best) addBest(`Best rated in ${area}`);
      if (parsed.cheap) add("budget", `Budget-friendly in ${area}`);
      add("area", area);
      for (const a of numbered) add("area", a);
      addBest(`Best rated in ${area}`);
      if (parsed.best) for (const a of numbered) addBest(`Best rated in ${a}`);
      const here = items.filter((r) => inArea(r, area));
      FOODS.map((f) => ({ f, total: here.filter((r) => restaurantMatchesCategory(r, f.key)).length }))
        .filter((x) => x.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 3)
        .forEach((x) => add("food", `${x.f.label} in ${area}`));
      add("budget", `Budget-friendly in ${area}`);
    }
  } else if (partialFood) {
    add("food", partialFood.label);
    const serving = items.filter((r) => restaurantMatchesCategory(r, partialFood.key));
    for (const a of busiest(serving).slice(0, 4)) add("food", `${partialFood.label} in ${a}`);
    addBest(`Best rated ${partialFood.label.toLowerCase()}`);
  } else if (parsed.best || "best rated".startsWith(raw) || "top rated".startsWith(raw)) {
    addBest("Best rated");
    const rated = items.filter((r) => r.rating);
    const withRatings = busiest(rated);
    for (const a of [...withRatings, ...busiest(items).filter((a) => !withRatings.includes(a))].slice(0, 4)) {
      addBest(`Best rated in ${a}`);
    }
  } else if (parsed.cheap) {
    add("budget", "Budget-friendly");
    const cheap = items.filter((r) => r.price_range === "৳");
    for (const a of busiest(cheap).slice(0, 4)) add("budget", `Budget-friendly in ${a}`);
  }

  const names: Suggestion[] = items
    .filter((r) => normalize(r.name).includes(raw))
    .sort(
      (a, b) =>
        Number(!normalize(a.name).startsWith(raw)) - Number(!normalize(b.name).startsWith(raw)) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, found.length ? 3 : 6)
    .map((r) => ({ kind: "place", id: r.id, label: r.name, detail: [r.cuisine, r.area].filter(Boolean).join(" · ") }));

  // Anything else ("sushi", "kacchi bhai"): offer to show every match.
  if (found.length === 0) add("text", query.trim());

  return [...found.slice(0, 7), ...names];
}
