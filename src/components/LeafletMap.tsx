"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Clock, Tag, ArrowRight } from "lucide-react";
import type { Restaurant } from "@/lib/restaurants";
import { distanceKm } from "@/lib/restaurants";
import { foodKind, restaurantPhoto, type FoodKind } from "@/lib/foodKind";
import { useOpenNow } from "@/lib/openingHours";
import { clusterPoints, mainGroup } from "@/lib/mapPoints";
import RatingBadge from "./RatingBadge";
import RestaurantImage from "./RestaurantImage";
import ReservationModal from "./ReservationModal";
import ClaimOfferModal from "./ClaimOfferModal";

const DEFAULT_CENTER = { lat: 23.8103, lng: 90.4125 }; // Dhaka, Bangladesh fallback
// From this zoom in, every restaurant gets its own pin.
const SPLIT_ZOOM = 17;

const pinCache = new Map<string, L.DivIcon>();

function foodPin(kind: FoodKind): L.DivIcon {
  let icon = pinCache.get(kind.key);
  if (!icon) {
    icon = L.divIcon({
      className: "fp-marker",
      html: `<span class="fp-pin" style="--pin:${kind.color}"><span>${kind.emoji}</span></span>`,
      iconSize: [36, 44],
      iconAnchor: [18, 43],
      popupAnchor: [0, -38],
    });
    pinCache.set(kind.key, icon);
  }
  return icon;
}

function clusterIcon(count: number): L.DivIcon {
  const size = count < 10 ? 36 : count < 50 ? 42 : 50;
  return L.divIcon({
    className: "fp-marker",
    html: `<span class="fp-cluster" style="width:${size}px;height:${size}px">${count}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const USER_LOCATION_ICON = L.divIcon({
  className: "fp-marker",
  html: '<span class="fp-me"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

type LocatedRestaurant = Restaurant & { latitude: number; longitude: number };

// Moves the existing map instead of recreating it. With no visitor location it
// frames the busiest city: averaging Dhaka with Chattogram used to open the map
// on empty countryside between them.
function MapViewController({
  restaurants,
  userLocation,
}: {
  restaurants: LocatedRestaurant[];
  userLocation?: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  const framed = useMemo(() => mainGroup(restaurants), [restaurants]);
  const signature = userLocation
    ? `me:${userLocation.lat},${userLocation.lng}`
    : `list:${framed.length}:${framed[0]?.id}:${framed[framed.length - 1]?.id}`;

  useEffect(() => {
    const hasSize = () => map.getSize().x > 100 && map.getSize().y > 100;
    function move() {
      if (userLocation) {
        map.setView(userLocation, 15);
      } else if (framed.length > 0) {
        map.fitBounds(L.latLngBounds(framed.map((r) => [r.latitude, r.longitude])), { padding: [30, 30], maxZoom: 16 });
      }
    }
    // Framing a map that has no size yet zooms right in on one spot, so
    // re-measure first, and wait if the box hasn't been laid out.
    map.invalidateSize({ animate: false });
    if (hasSize()) {
      move();
      return;
    }
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      if (hasSize()) {
        observer.disconnect();
        move();
      }
    });
    observer.observe(map.getContainer());
    return () => observer.disconnect();
    // Only move when what's being shown changes, not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, signature]);
  return null;
}

function PopupCard({
  restaurant,
  distance,
  onReserve,
  onClaim,
}: {
  restaurant: LocatedRestaurant;
  distance?: number;
  onReserve: () => void;
  onClaim: () => void;
}) {
  const open = useOpenNow(restaurant);

  return (
    <div className="w-full">
      <div className="relative -mx-3.5 -mt-3.5 mb-2 h-24 w-[calc(100%+1.75rem)] overflow-hidden bg-muted">
        <RestaurantImage restaurant={restaurant} width={520} tagClassName="bottom-1.5 left-2" />
      </div>

      <Link href={`/restaurant/${restaurant.id}`} className="text-sm font-bold leading-snug !text-foreground hover:underline">
        {restaurant.name}
      </Link>

      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <RatingBadge rating={restaurant.rating} />
        <span className="text-xs text-muted-foreground">{restaurant.cuisine ?? "—"}</span>
        {restaurant.price_range && <span className="text-xs text-muted-foreground">· {restaurant.price_range}</span>}
      </div>

      {restaurant.address && (
        <div className="mt-1.5 flex items-start gap-1 text-xs text-muted-foreground">
          <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
          <span className="line-clamp-2">{restaurant.address}</span>
        </div>
      )}

      {(open !== null || distance !== undefined) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {open !== null && (
            <span
              className={`flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                open ? "bg-emerald-100 text-emerald-700" : "bg-zinc-200 text-zinc-600"
              }`}
            >
              <Clock className="h-2.5 w-2.5" />
              {open ? "Open now" : "Closed"}
            </span>
          )}
          {distance !== undefined && (
            <span className="text-[10px] font-medium text-muted-foreground">{distance.toFixed(1)} km away</span>
          )}
        </div>
      )}

      {restaurant.offer && (
        <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-primary">
          <Tag className="h-3 w-3" />
          {restaurant.offer.title}
        </div>
      )}

      <div className="mt-2.5 flex gap-1.5">
        <button
          type="button"
          onClick={onReserve}
          className="flex-1 rounded-full bg-primary px-2 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"
        >
          Reserve
        </button>
        {restaurant.offer && (
          <button
            type="button"
            onClick={onClaim}
            className="flex-1 rounded-full bg-brand-sunny px-2 py-1.5 text-xs font-bold text-zinc-900 hover:opacity-90"
          >
            Claim
          </button>
        )}
      </div>

      <Link
        href={`/restaurant/${restaurant.id}`}
        className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-semibold !text-secondary hover:underline"
      >
        View details &amp; reviews
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

function RestaurantPins({
  restaurants,
  userLocation,
  onReserve,
  onClaim,
}: {
  restaurants: LocatedRestaurant[];
  userLocation?: { lat: number; lng: number } | null;
  onReserve: (id: string) => void;
  onClaim: (id: string) => void;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const groups = useMemo(() => clusterPoints(restaurants, zoom, SPLIT_ZOOM), [restaurants, zoom]);

  return (
    <>
      {groups.map((group) => {
        if (group.items.length > 1) {
          return (
            <Marker
              key={`group-${group.items[0].id}-${group.items.length}`}
              position={[group.lat, group.lng]}
              icon={clusterIcon(group.items.length)}
              title={`${group.items.length} restaurants. Click to zoom in.`}
              eventHandlers={{
                click: () =>
                  map.flyToBounds(L.latLngBounds(group.items.map((r) => [r.latitude, r.longitude])), {
                    padding: [60, 60],
                    maxZoom: Math.min(SPLIT_ZOOM, map.getZoom() + 3),
                    duration: 0.6,
                  }),
              }}
            />
          );
        }

        const restaurant = group.items[0];
        const distance =
          userLocation && !restaurant.rough_pin
            ? distanceKm(userLocation, { lat: restaurant.latitude, lng: restaurant.longitude })
            : undefined;

        return (
          <Marker
            key={restaurant.id}
            position={[group.lat, group.lng]}
            icon={foodPin(foodKind(restaurant.cuisine, restaurant.name))}
            title={restaurant.name}
          >
            <Popup minWidth={230} maxWidth={250}>
              <PopupCard
                restaurant={restaurant}
                distance={distance}
                onReserve={() => onReserve(restaurant.id)}
                onClaim={() => onClaim(restaurant.id)}
              />
            </Popup>
          </Marker>
        );
      })}
    </>
  );
}

export default function LeafletMap({
  restaurants,
  userLocation,
}: {
  restaurants: LocatedRestaurant[];
  userLocation?: { lat: number; lng: number } | null;
}) {
  // The modals live outside the popup, so they stay open if the pin regroups.
  const [reserveId, setReserveId] = useState<string | null>(null);
  const [claimId, setClaimId] = useState<string | null>(null);

  const reserving = restaurants.find((r) => r.id === reserveId) ?? null;
  const claiming = restaurants.find((r) => r.id === claimId) ?? null;
  const [initialCenter] = useState(() => {
    const first = mainGroup(restaurants)[0];
    return userLocation ?? (first ? { lat: first.latitude, lng: first.longitude } : DEFAULT_CENTER);
  });

  return (
    <>
      <MapContainer center={initialCenter} zoom={13} scrollWheelZoom className="h-full w-full">
        <TileLayer
          className="fp-tiles"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <MapViewController restaurants={restaurants} userLocation={userLocation} />
        <RestaurantPins
          restaurants={restaurants}
          userLocation={userLocation}
          onReserve={setReserveId}
          onClaim={setClaimId}
        />

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={USER_LOCATION_ICON} zIndexOffset={1000}>
            <Popup>Your location</Popup>
          </Marker>
        )}
      </MapContainer>

      {reserving && (
        <ReservationModal
          restaurantId={reserving.id}
          restaurantName={reserving.name}
          restaurantImage={restaurantPhoto(reserving, 160).src}
          restaurantAddress={reserving.address}
          onClose={() => setReserveId(null)}
        />
      )}
      {claiming?.offer && (
        <ClaimOfferModal
          offerId={claiming.offer.id}
          restaurantId={claiming.id}
          offerTitle={claiming.offer.title}
          offerEndsAt={claiming.offer.ends_at}
          onClose={() => setClaimId(null)}
        />
      )}
    </>
  );
}
