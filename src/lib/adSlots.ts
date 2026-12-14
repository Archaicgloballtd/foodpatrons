// Prices are a starting rate card (BDT/month) — edit freely once you have a
// sense of real demand. Nothing charges automatically yet: a request just
// records the price the restaurant agreed to at request time.
// The keys are also listed in the database (ads_slot_check), so a new key needs
// a migration; labels and prices don't.
export const AD_SLOTS = [
  { key: "home_popup", label: "Homepage pop-up", description: "A pop-up on the home page, once a visit, for returning visitors.", price: 8000 },
  { key: "home_banner", label: "Homepage banner", description: "A card in the homepage feed, under the near-you section.", price: 6000 },
  { key: "explore_top", label: "Explore page top", description: "Top of the page most people use to browse restaurants.", price: 5000 },
  { key: "sidebar", label: "Under Explore results", description: "A card below the results on the Explore page.", price: 3000 },
  {
    key: "restaurant_card",
    label: "Sponsored suggestion",
    description:
      "Suggested in the search box, the home page bubbles, near-you results and among listings. Where we know the diner's location, only within 5 km.",
    price: 2500,
  },
  { key: "footer", label: "Footer", description: "Lightweight, lowest-cost visibility at the bottom of the home page.", price: 1500 },
] as const;

export type AdSlotKey = (typeof AD_SLOTS)[number]["key"];

/** Sponsored suggestions are only shown this close to a diner whose location we know. */
export const SUGGESTION_RADIUS_KM = 5;
