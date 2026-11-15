import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getCachedRestaurants } from "@/lib/restaurantsCache";
import { normalizeArea } from "@/lib/personalization";

export const metadata = {
  title: "About — foodpatrons",
  description: "foodpatrons helps you find restaurant deals and book tables in Dhaka and across Bangladesh.",
};

export default async function AboutPage() {
  const { restaurants } = await getCachedRestaurants();
  const areaCount = new Set(restaurants.map((r) => normalizeArea(r.area).toLowerCase()).filter(Boolean)).size;

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 text-sm leading-relaxed text-foreground/80 sm:px-6">
        <h1 className="text-3xl font-extrabold text-foreground">About foodpatrons</h1>
        <p className="mt-3 text-lg text-foreground">Find restaurant deals and book tables in Dhaka.</p>
        <p className="mt-3">
          foodpatrons is a free restaurant guide for Bangladesh, starting with Dhaka.
          {restaurants.length > 0 && (
            <>
              {" "}
              Right now it lists {restaurants.length} restaurants across {areaCount} areas.
            </>
          )}
        </p>

        <h2 className="mt-8 text-lg font-bold text-foreground">What you can do</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Browse restaurants by area or by the kind of food you want, or see what&apos;s near you on the map.</li>
          <li>Request a table and get a confirmation code.</li>
          <li>Claim restaurant offers.</li>
          <li>Read and write reviews, and organise a meetup at a restaurant with other people.</li>
        </ul>

        <h2 className="mt-8 text-lg font-bold text-foreground">Where the listings come from</h2>
        <p className="mt-2">
          Listings are put together from public information such as restaurants&apos; own pages, maps and directories,
          and corrected by owners who claim their restaurant. When we can&apos;t confirm a detail like opening hours, a
          phone number or a location, we leave it blank rather than guess. If something is wrong, tell us on the{" "}
          <Link href="/contact" className="font-semibold text-primary underline">
            contact page
          </Link>
          .
        </p>

        <h2 className="mt-8 text-lg font-bold text-foreground">Own a restaurant?</h2>
        <p className="mt-2">
          Listing is free for now.{" "}
          <Link href="/list-your-business" className="font-semibold text-primary underline">
            See how to list or claim yours
          </Link>
          .
        </p>
      </main>
      <Footer />
    </div>
  );
}
