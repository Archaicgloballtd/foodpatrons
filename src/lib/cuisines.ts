// Turns the many ways a cuisine is written ("Thai / Chinese", "Kacchi Biryani",
// "Buffet / Thai / Indian") into one short list people can pick from. A
// restaurant can belong to several: "Thai & Chinese" is both Thai and Chinese.

export type Cuisine = {
  key: string;
  label: string;
  emoji: string;
  /** What in a restaurant's cuisine text puts it in this group. */
  match: RegExp;
  /** Words that mean this group when typed into the search box. */
  words: string[];
};

// Order only affects how ties are listed; every group is tested independently.
export const CUISINES: Cuisine[] = [
  { key: "bangladeshi", label: "Bangladeshi", emoji: "🍚", match: /bangladeshi|bengali|bangla|deshi|desi\b|local|mezban|chittagonian|handi|pitha|singara|home[- ]?(style|made)|hilsha|chui jhal|traditional/, words: ["bangladeshi", "bengali", "bangla", "deshi", "local food"] },
  { key: "biryani", label: "Biryani", emoji: "🍛", match: /biryani|biriyani|kacchi|tehari|khichuri|polao|pulao/, words: ["biryani", "biriyani", "kacchi", "tehari", "polao"] },
  { key: "indian", label: "Indian", emoji: "🍲", match: /indian|mughal|nawabi|tandoori|punjabi|curry/, words: ["indian", "mughlai", "tandoori", "curry"] },
  { key: "chinese", label: "Chinese", emoji: "🥡", match: /chinese|hakka|sichuan|hunan|momo|dim ?sum/, words: ["chinese", "hakka", "momo"] },
  { key: "thai", label: "Thai", emoji: "🍤", match: /thai/, words: ["thai"] },
  { key: "japanese", label: "Japanese", emoji: "🍣", match: /japanese|sushi|ramen/, words: ["japanese", "sushi", "ramen"] },
  { key: "korean", label: "Korean", emoji: "🥘", match: /korean/, words: ["korean"] },
  { key: "asian", label: "Pan-Asian", emoji: "🥢", match: /asian|indonesian|sri lankan|tibetan|vietnam|bokhara/, words: ["pan asian", "asian"] },
  { key: "italian", label: "Italian & pizza", emoji: "🍕", match: /italian|pasta|pizza|pizzeria/, words: ["italian", "pasta", "pizzas", "pizza", "pizzeria"] },
  { key: "burgers", label: "Burgers & sandwiches", emoji: "🍔", match: /burger|sandwich|subs\b|wrap/, words: ["burgers", "burger", "sandwiches", "sandwich"] },
  { key: "fastfood", label: "Fast food", emoji: "🍟", match: /fast[- ]?food|fried chicken|peri-peri|broast|snack|street[- ]?food/, words: ["fast food", "fried chicken", "street food", "snacks"] },
  { key: "continental", label: "Continental & Western", emoji: "🥩", match: /continental|western|european|french|spanish|portuguese|mexican|american|argentin|brazilian|gastropub|bistro|bar & restaurant/, words: ["continental", "western", "european", "mexican", "american"] },
  { key: "middleeast", label: "Middle Eastern", emoji: "🌯", match: /lebanese|turkish|arabic|arabian|middle eastern|afghan|yemeni|persian|iranian|mediterranean|shawarma/, words: ["middle eastern", "arabic", "arabian", "lebanese", "turkish", "shawarma", "mediterranean"] },
  { key: "grill", label: "Grill, BBQ & kebab", emoji: "🍢", match: /kebab|kabab|bbq|barbe(que|cue)|grill|charcoal|steak|tandoor/, words: ["grill", "bbq", "barbecue", "kebab", "kebabs", "kabab", "steak", "steaks", "steakhouse"] },
  { key: "seafood", label: "Seafood", emoji: "🐟", match: /sea ?food|fish|hilsha/, words: ["seafood", "sea food", "fish"] },
  { key: "cafe", label: "Cafe & coffee", emoji: "☕", match: /cafe|café|coffee|espresso|roast|\btea\b|juice|bubble|karak/, words: ["cafes", "cafe", "coffee shop", "coffee", "tea"] },
  { key: "bakery", label: "Bakery & desserts", emoji: "🍰", match: /bakery|dessert|cake|pastry|patisserie|sweet|chocolate|ice ?cream|waffle/, words: ["bakery", "desserts", "dessert", "cakes", "cake", "sweets", "pastry"] },
  { key: "buffet", label: "Buffet", emoji: "🍱", match: /buffet|food court/, words: ["buffets", "buffet"] },
  { key: "multi", label: "Multi-cuisine", emoji: "🍽️", match: /multi|mixed cuisine|international|global|local\/international|food court/, words: ["multi cuisine", "multi", "international", "global"] },
  { key: "fusion", label: "Fusion", emoji: "✨", match: /fusion/, words: ["fusion"] },
];

export const CUISINE_BY_KEY = new Map(CUISINES.map((c) => [c.key, c]));

export type CuisineSubject = { name: string; cuisine: string | null; tags?: string[] | null };

// Dish words in a name are a strong clue even when the cuisine label says something else
// ("Pizza Hut" filed as fast food, "Kacchi Bhai" as Bangladeshi).
const NAME_HINTS: [string, RegExp][] = [
  ["italian", /pizza/],
  ["burgers", /burger/],
  ["biryani", /biryani|biriyani|kacchi|tehari/],
  ["grill", /bbq|barbe(que|cue)|kebab|kabab|steak|grill/],
  ["japanese", /sushi|ramen/],
  ["cafe", /cafe|café|coffee/],
  ["bakery", /bakery|patisserie/],
  ["seafood", /sea ?food/],
  ["fastfood", /fried chicken/],
];

const cache = new Map<string, string[]>();

/** The groups a restaurant belongs to, from its cuisine text, plus dish words in its name. */
export function cuisinesOf(r: CuisineSubject): string[] {
  const id = `${r.name}|${r.cuisine ?? ""}|${(r.tags ?? []).join(",")}`;
  const known = cache.get(id);
  if (known) return known;

  const find = (text: string) => CUISINES.filter((c) => c.match.test(text)).map((c) => c.key);
  const keys = new Set(find((r.cuisine ?? "").toLowerCase()));
  const name = r.name.toLowerCase();
  // With no cuisine label to go on, the whole name is read; otherwise only the dish words.
  if (keys.size === 0) find(name).forEach((k) => keys.add(k));
  for (const [key, pattern] of NAME_HINTS) if (pattern.test(name)) keys.add(key);
  if ((r.tags ?? []).includes("buffet")) keys.add("buffet");
  const result = [...keys];
  cache.set(id, result);
  return result;
}

/** Rooftop is a place feature rather than a cuisine, but it is searched the same way. */
export function isRooftop(r: CuisineSubject): boolean {
  return (r.tags ?? []).includes("rooftop") || /rooftop|roof top/i.test(r.cuisine ?? "");
}
