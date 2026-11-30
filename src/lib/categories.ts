import {
  Clock,
  CalendarCheck,
  Coffee,
  Building2,
  UtensilsCrossed,
  Pizza,
  Sandwich,
  Beef,
  Wheat,
  Soup,
  Fish,
  Cake,
  type LucideIcon,
} from "lucide-react";
import { openNow } from "@/lib/openingHours";

export type Category = {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Gives each filter chip its own colour. */
  color: string;
  /** Words that count as a match in a restaurant's name, cuisine, address or
   * description. Falls back to the key itself. Lets "Rice" find biryani and
   * polao spots, not just places with the literal word "rice" in the name. */
  keywords?: string[];
};

export const categories: Category[] = [
  { key: "open-now", label: "Open Now", icon: Clock, color: "#059669" },
  { key: "book-tonight", label: "Book Tonight", icon: CalendarCheck, color: "#7c3aed" },
  { key: "cafe", label: "Cafe", icon: Coffee, color: "#a16207" },
  { key: "rooftop", label: "Rooftop", icon: Building2, color: "#0284c7" },
  { key: "buffet", label: "Buffet", icon: UtensilsCrossed, color: "#c026d3" },
  { key: "pizza", label: "Pizza", icon: Pizza, color: "#e11d48", keywords: ["pizza", "pizzeria", "italian"] },
  { key: "burger", label: "Burgers", icon: Sandwich, color: "#d97706", keywords: ["burger", "fast food", "sandwich"] },
  { key: "steak", label: "Steak & Grill", icon: Beef, color: "#9f1239", keywords: ["steak", "grill", "bbq", "barbecue", "barbeque"] },
  {
    key: "rice",
    label: "Rice & Biryani",
    icon: Wheat, color: "#ea580c",
    keywords: ["rice", "biryani", "biriyani", "polao", "pulao", "tehari", "khichuri", "kacchi"],
  },
  {
    key: "noodles",
    label: "Noodles",
    icon: Soup, color: "#0f766e",
    keywords: ["noodle", "ramen", "chinese", "thai", "hakka", "dim sum", "pho"],
  },
  { key: "seafood", label: "Seafood", icon: Fish, color: "#2563eb", keywords: ["seafood", "sea food", "fish", "sushi"] },
  {
    key: "dessert",
    label: "Desserts",
    icon: Cake, color: "#db2777",
    keywords: ["dessert", "cake", "bakery", "chocolate", "ice cream", "pastry", "patisserie"],
  },
];

type CategorySubject = {
  name?: string;
  cuisine: string | null;
  address: string | null;
  description?: string | null;
  offer: unknown;
  is_open: boolean;
  opening_hours?: string | null;
  tags?: string[] | null;
};

export function restaurantMatchesCategory(restaurant: CategorySubject, key: string): boolean {
  if (key === "offers") return !!restaurant.offer;
  // "Book Tonight" means bookable right now — same restaurants as Open Now,
  // each already has a working Reserve button/form on its card.
  // "Open now" needs readable hours; "Book tonight" only needs the place to be taking bookings.
  if (key === "open-now") return openNow(restaurant.opening_hours ?? null, restaurant.is_open) === true;
  if (key === "book-tonight") return restaurant.is_open;

  const tags = restaurant.tags ?? [];
  if (key === "rooftop" || key === "buffet") {
    if (tags.includes(key)) return true;
  }

  const keywords = categories.find((c) => c.key === key)?.keywords ?? [key.replace(/-/g, " ")];
  const haystack =
    `${restaurant.name ?? ""} ${restaurant.cuisine ?? ""} ${restaurant.address ?? ""} ${restaurant.description ?? ""}`.toLowerCase();
  return keywords.some((word) => haystack.includes(word));
}
