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
    { icon: UtensilsCrossed, value: restaurantCount, label: "Restaurants listed", bg: "bg-primary/12", text: "text-primary" },
    { icon: MapPin, value: areaCount, label: "Areas covered", bg: "bg-brand-purple/12", text: "text-brand-purple" },
  ];

  return (
    <section className="border-y border-border bg-white px-4 py-12 sm:px-6">
      <div className="mx-auto grid max-w-md grid-cols-2 gap-8">
        {stats.map(({ icon: Icon, value, label, bg, text }) => (
          <div key={label} className="flex flex-col items-center text-center">
            <div className={`flex h-12 w-12 items-center justify-center rounded-full ${bg}`}>
              <Icon className={`h-5 w-5 ${text}`} />
            </div>
            <span className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">{value}</span>
            <span className="mt-1 text-sm font-medium text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
