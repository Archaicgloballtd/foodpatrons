import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { NO_PHOTOS, listPhotos } from "@/lib/restaurantPhotos";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RestaurantProfile from "@/components/RestaurantProfile";
import SimilarRestaurants from "@/components/SimilarRestaurants";
import TrackRecentlyViewed from "@/components/TrackRecentlyViewed";
import { getRestaurantById, type Restaurant } from "@/lib/restaurants";
import { getCachedRestaurants } from "@/lib/restaurantsCache";
import { normalizeArea } from "@/lib/personalization";
import { comparePlaces } from "@/lib/ranking";

function firstCuisine(cuisine: string | null): string {
  return cuisine?.split(/[,&/]/)[0]?.trim().toLowerCase() ?? "";
}

// Same neighborhood first, then same cuisine; within those, the usual order of
// distance (from this restaurant) and rating.
function pickSimilar(current: Restaurant, all: Restaurant[]): Restaurant[] {
  const area = normalizeArea(current.area).toLowerCase();
  const cuisine = firstCuisine(current.cuisine);
  const usual = comparePlaces(
    current.latitude !== null && current.longitude !== null ? { lat: current.latitude, lng: current.longitude } : null,
  );

  return all
    .filter((r) => r.id !== current.id)
    .map((r) => {
      const sameArea = !!area && normalizeArea(r.area).toLowerCase() === area;
      const sameCuisine = !!cuisine && firstCuisine(r.cuisine) === cuisine;
      const score = (sameArea ? 3 : 0) + (sameCuisine ? 2 : 0);
      return { r, score, relevant: sameArea || sameCuisine };
    })
    .filter((s) => s.relevant)
    .sort((a, b) => b.score - a.score || usual(a.r, b.r))
    .slice(0, 3)
    .map((s) => s.r);
}

// Listing storage needs the server key. A failure just means no extra pictures.
async function photosFor(restaurantId: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NO_PHOTOS;
  try {
    return await listPhotos(createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } }), restaurantId);
  } catch {
    return NO_PHOTOS;
  }
}

export default async function RestaurantPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { restaurant, error } = await getRestaurantById(id);

  if (!restaurant && !error) notFound();

  const similar = restaurant ? pickSimilar(restaurant, (await getCachedRestaurants()).restaurants) : [];
  const area = restaurant ? normalizeArea(restaurant.area) : "";
  // Only for a listing the public can already see.
  const photos = restaurant ? await photosFor(restaurant.id) : NO_PHOTOS;

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1">
        {error && !restaurant ? (
          <p className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-destructive">
            Couldn&apos;t load this restaurant: {error}
          </p>
        ) : restaurant ? (
          <>
            <TrackRecentlyViewed restaurantId={restaurant.id} />
            <RestaurantProfile restaurant={restaurant} photos={photos} />
            <SimilarRestaurants heading={area ? `More around ${area}` : "You might also like"} restaurants={similar} />
          </>
        ) : null}
      </main>
      <Footer />
    </div>
  );
}
