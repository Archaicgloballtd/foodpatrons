import { UtensilsCrossed, MapPin } from "lucide-react";
import type { Restaurant } from "@/lib/restaurants";
import { normalizeArea } from "@/lib/personalization";

// Plain, server-rendered numbers on purpose. The old version counted up from
// 0 once scrolled into view, so anyone who hadn't scrolled (and every search
// engine) saw "0". Only stats we can state truthfully are shown: "open right
// now" and "cuisines" were removed because the open flag isn't real opening
// hours and cuisine labels aren't normalized.
export default function StatsStrip({ restaurants }: { restaurants: Restaurant[] }) {
  const restaurantCount = restaurants.length;
  const areaCount = new Set(restaurants.map((r) => normalizeArea(r.area).toLowerCase()).filter(Boolean)).size;

  if (restaurantCount === 0) return null;

  const stats = [
    { icon: UtensilsCrossed, value: restaurantCount, label: "Restaurants listed", tile: "from-orange-500 to-rose-500", text: "from-orange-600 to-rose-600" },
    { icon: MapPin, value: areaCount, label: "Areas covered", tile: "from-violet-600 to-fuchsia-500", text: "from-violet-700 to-fuchsia-600" },
  ];

  return (
    <section className="border-y border-border bg-gradient-to-r from-orange-50 via-white to-violet-50 px-4 py-12 sm:px-6">
      <div className="mx-auto grid max-w-md grid-cols-2 gap-8">
        {stats.map(({ icon: Icon, value, label, tile, text }, i) => (
          <div key={label} className="flex flex-col items-center text-center">
            <div
              style={{ animationDelay: `${i * 0.35}s` }}
              className={`sc-icon-hop flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg ${tile}`}
            >
              <Icon className="h-8 w-8 text-white" />
            </div>
            <span className={`mt-3 bg-gradient-to-r bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl ${text}`}>
              {value}
            </span>
            <span className="mt-1 text-sm font-medium text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
