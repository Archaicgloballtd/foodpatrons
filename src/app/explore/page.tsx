import Navbar from "@/components/Navbar";
import ExploreExperience from "@/components/ExploreExperience";
import Footer from "@/components/Footer";
import AdSlotList from "@/components/AdSlotList";
import { getCachedRestaurants } from "@/lib/restaurantsCache";
import { filtersFromParams } from "@/lib/filters";

export const metadata = {
  title: "Explore — foodpatrons",
  description: "Browse restaurants near you.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { restaurants, error } = await getCachedRestaurants();
  const params = await searchParams;
  const text = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex flex-1 flex-col">
        <ExploreExperience
          restaurants={restaurants}
          error={error}
          initialCategory={text(params.category) ?? "All"}
          initialQuery={text(params.q) ?? ""}
          initialFilters={filtersFromParams(params)}
          initialSort={text(params.sort) ?? null}
          initialZone={text(params.zone) ?? null}
          initialSpot={text(params.spot) ?? null}
          showMeOnArrival={text(params.near) === "1"}
          topAd={<AdSlotList slot="explore_top" />}
          sidebarAd={<AdSlotList slot="sidebar" />}
          cardAd={<AdSlotList slot="restaurant_card" />}
        />
      </main>
      <Footer />
    </div>
  );
}
