// Optional personal details a user adds on their profile page. They live in the
// sign-in account's metadata, so only that user's own session carries them.
// Users can write any value there directly, so everything read back is checked.
import type { User } from "@supabase/supabase-js";

export const BIO_MAX = 160;
export const AREA_MAX = 60;

export const FAVORITE_FOODS = [
  "Biryani & rice",
  "Bangladeshi",
  "Pizza",
  "Burgers",
  "Steak & grill",
  "Chinese & Thai",
  "Noodles",
  "Seafood",
  "Street food",
  "Buffet",
  "Cafe & coffee",
  "Desserts",
];

export const AREA_SUGGESTIONS = [
  "Gulshan",
  "Banani",
  "Baridhara",
  "Bashundhara",
  "Dhanmondi",
  "Mirpur",
  "Mohammadpur",
  "Uttara",
  "Old Dhaka",
  "Chattogram",
];

export type ProfileDetails = {
  avatarUrl: string | null;
  bio: string;
  homeArea: string;
  favoriteFoods: string[];
};

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function readProfileDetails(user: User | null | undefined): ProfileDetails {
  const meta: Record<string, unknown> = user?.user_metadata ?? {};

  // Only show a photo that sits in this user's own folder in our storage.
  const ownFolder = `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "")}/storage/v1/object/public/avatars/${user?.id}/`;
  const url = meta.avatar_url;
  const avatarUrl = user && typeof url === "string" && url.startsWith(ownFolder) ? url : null;

  const foods = Array.isArray(meta.favorite_foods) ? meta.favorite_foods : [];

  return {
    avatarUrl,
    bio: text(meta.bio, BIO_MAX),
    homeArea: text(meta.home_area, AREA_MAX),
    favoriteFoods: FAVORITE_FOODS.filter((food) => foods.includes(food)),
  };
}

export function initialsFor(name: string | null | undefined, email: string | null | undefined): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
  }
  return (email?.[0] ?? "?").toUpperCase();
}
