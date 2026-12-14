"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Clock, Tag, ArrowRight, LocateFixed, ExternalLink, Navigation } from "lucide-react";
import type { Restaurant } from "@/lib/restaurants";
import { distanceKm } from "@/lib/restaurants";
import { foodKind, restaurantPhoto, type FoodKind } from "@/lib/foodKind";
import { useOpenNow } from "@/lib/useOpenNow";
import { clusterPoints, coreGroup, mainGroup, nearestTo } from "@/lib/mapPoints";
import { directionsLink } from "@/lib/mapsLinks";
import type { Coords } from "@/lib/geo";
import type { MapFocus } from "./RestaurantMap";
import RatingBadge from "./RatingBadge";
import RestaurantImage from "./RestaurantImage";
import ReservationModal from "./ReservationModal";
import ClaimOfferModal from "./ClaimOfferModal";

const DEFAULT_CENTER = { lat: 23.8103, lng: 90.4125 }; // Dhaka, Bangladesh fallback
// From this zoom in, every restaurant gets its own pin.
const SPLIT_ZOOM = 16;
// "Near me" opens right around the visitor. A device that can only place you
// roughly (common on laptops) gets a slightly wider view, with a note saying so.
const NEAR_ZOOM = 18;
const ROUGH_ZOOM = 16;
const ROUGH_METRES = 1000;
// A chosen area never opens wider than this; a chosen part of one, closer still.
const AREA_ZOOM = 15;
const PART_ZOOM = 16;
const AREA_MAX_ZOOM = 17;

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

/**
 * Runs `move` once the map has a real size. Framing a map that isn't laid out
 * yet zooms right in on one spot.
 */
function whenSized(map: L.Map, move: () => void): (() => void) | undefined {
  const hasSize = () => map.getSize().x > 100 && map.getSize().y > 100;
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
}

function centreOnVisitor(map: L.Map, me: Coords, restaurants: LocatedRestaurant[]) {
  if ((me.accuracy ?? 0) > ROUGH_METRES) {
    map.setView(me, ROUGH_ZOOM);
    return;
  }
  map.setView(me, NEAR_ZOOM, { animate: false });
  // Step back once if that close would show hardly anything.
  const bounds = map.getBounds();
  const shown = restaurants.filter((r) => bounds.contains([r.latitude, r.longitude])).length;
  if (shown < 3) map.setView(me, NEAR_ZOOM - 1, { animate: false });
}

// Moves the existing map instead of recreating it. A chosen area comes first,
// then the visitor's own location, then the busiest city: averaging Dhaka with
// Chattogram used to open the map on empty countryside between them.
function MapViewController({
  restaurants,
  userLocation,
  focus,
  locateTick,
}: {
  restaurants: LocatedRestaurant[];
  userLocation?: Coords | null;
  focus?: MapFocus | null;
  locateTick: number;
}) {
  const map = useMap();
  const framed = useMemo(() => (focus ? coreGroup(restaurants) : mainGroup(restaurants)), [restaurants, focus]);
  const listed = `${framed.length}:${framed[0]?.id}:${framed[framed.length - 1]?.id}`;
  const signature = focus ? `area:${focus.key}:${listed}` : userLocation ? `me:${userLocation.lat},${userLocation.lng}` : `list:${listed}`;

  useEffect(
    () =>
      whenSized(map, () => {
        if (!focus && userLocation) {
          centreOnVisitor(map, userLocation, restaurants);
          return;
        }
        if (framed.length === 0) return;
        const bounds = L.latLngBounds(framed.map((r) => [r.latitude, r.longitude]));
        if (!focus) {
          map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
          return;
        }
        const fit = map.getBoundsZoom(bounds, false, L.point(40, 40));
        const least = focus.tight ? PART_ZOOM : AREA_ZOOM;
        map.setView(bounds.getCenter(), Math.min(AREA_MAX_ZOOM, Math.max(least, fit)), { animate: false });
      }),
    // Only move when what's being shown changes, not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map, signature],
  );

  // Tapping "Use my location" always brings the map to the visitor, area or not.
  const handled = useRef(0);
  useEffect(() => {
    if (!userLocation || locateTick === handled.current) return;
    return whenSized(map, () => {
      handled.current = locateTick;
      centreOnVisitor(map, userLocation, restaurants);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, locateTick, userLocation]);

  return null;
}

/** Buttons and a short note laid over the map. */
function MapOverlay({ restaurants, userLocation }: { restaurants: LocatedRestaurant[]; userLocation?: Coords | null }) {
  const map = useMap();
  const read = useCallback(() => {
    const bounds = map.getBounds();
    const centre = map.getCenter();
    return {
      inView: restaurants.filter((r) => bounds.contains([r.latitude, r.longitude])).length,
      google: `https://www.google.com/maps/search/restaurants/@${centre.lat.toFixed(5)},${centre.lng.toFixed(5)},${map.getZoom()}z`,
    };
  }, [map, restaurants]);
  const [view, setView] = useState(read);
  useMapEvents({ moveend: () => setView(read()), resize: () => setView(read()) });
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the count depends on the live map as well as the list
  useEffect(() => setView(read()), [read]);

  // Clicks and scrolling on these shouldn't drag or zoom the map underneath.
  const guard = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    L.DomEvent.disableClickPropagation(node);
    L.DomEvent.disableScrollPropagation(node);
  }, []);

  const rough = (userLocation?.accuracy ?? 0) > ROUGH_METRES;
  const button =
    "flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-bold text-secondary shadow-md ring-1 ring-black/10 hover:bg-accent";

  return (
    <>
      <div ref={guard} className="absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2">
        {userLocation && (
          <button type="button" onClick={() => centreOnVisitor(map, userLocation, restaurants)} className={button}>
            <LocateFixed className="h-4 w-4 text-primary" />
            Centre on me
          </button>
        )}
        <a href={view.google} target="_blank" rel="noopener noreferrer" className={`${button} !text-secondary`}>
          <ExternalLink className="h-3.5 w-3.5 text-primary" />
          Google Maps
        </a>
      </div>
      <div ref={guard} className="absolute bottom-3 left-3 z-[1000] flex max-w-[75%] flex-col items-start gap-1.5">
        {rough && (
          <p className="rounded-xl bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-foreground shadow-md">
            Your device only gave a rough location (within about {Math.round((userLocation!.accuracy ?? 0) / 100) / 10} km).
          </p>
        )}
        <div className="flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-foreground shadow-md">
          <span role="status">
            {view.inView === 0 ? "No listed places in this view" : `${view.inView} place${view.inView === 1 ? "" : "s"} in view`}
          </span>
          {view.inView === 0 && restaurants.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const from = userLocation ?? map.getCenter();
                const near = nearestTo(from, restaurants, 5);
                map.fitBounds(L.latLngBounds([[from.lat, from.lng], ...near.map((r) => [r.latitude, r.longitude] as [number, number])]), {
                  padding: [40, 40],
                });
              }}
              className="font-extrabold text-primary underline"
            >
              Show nearest
            </button>
          )}
        </div>
      </div>
    </>
  );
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

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <a
          href={directionsLink(restaurant)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[11px] font-semibold !text-primary hover:underline"
        >
          <Navigation className="h-3 w-3" />
          Directions
        </a>
        <Link
          href={`/restaurant/${restaurant.id}`}
          className="flex items-center gap-1 text-[11px] font-semibold !text-secondary hover:underline"
        >
          Details &amp; reviews
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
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
  const [view, setView] = useState(() => ({ zoom: map.getZoom(), bounds: map.getBounds() }));
  const readView = () => setView({ zoom: map.getZoom(), bounds: map.getBounds() });
  useMapEvents({ moveend: readView, zoomend: readView });

  const groups = useMemo(() => {
    // Up close, draw only what is on or just off the screen: hundreds of pins
    // elsewhere in the country would only slow the phone down.
    const near =
      view.zoom >= SPLIT_ZOOM
        ? restaurants.filter((r) => view.bounds.pad(0.75).contains([r.latitude, r.longitude]))
        : restaurants;
    return clusterPoints(near, view.zoom, SPLIT_ZOOM);
  }, [restaurants, view]);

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
  focus,
  locateTick = 0,
}: {
  restaurants: LocatedRestaurant[];
  userLocation?: Coords | null;
  focus?: MapFocus | null;
  locateTick?: number;
}) {
  // The modals live outside the popup, so they stay open if the pin regroups.
  const [reserveId, setReserveId] = useState<string | null>(null);
  const [claimId, setClaimId] = useState<string | null>(null);

  const reserving = restaurants.find((r) => r.id === reserveId) ?? null;
  const claiming = restaurants.find((r) => r.id === claimId) ?? null;
  const [initialCenter] = useState(() => {
    const first = (focus ? coreGroup(restaurants) : mainGroup(restaurants))[0];
    const place = first ? { lat: first.latitude, lng: first.longitude } : null;
    return (focus ? place : (userLocation ?? place)) ?? DEFAULT_CENTER;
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
        <RestaurantPins
          restaurants={restaurants}
          userLocation={userLocation}
          onReserve={setReserveId}
          onClaim={setClaimId}
        />
        <MapOverlay restaurants={restaurants} userLocation={userLocation} />
        {/* Last on purpose: it moves the map at once, so the pieces above must already be listening. */}
        <MapViewController restaurants={restaurants} userLocation={userLocation} focus={focus} locateTick={locateTick} />

        {userLocation?.accuracy !== undefined && userLocation.accuracy > 30 && (
          <Circle
            center={userLocation}
            radius={userLocation.accuracy}
            pathOptions={{ color: "#3268da", weight: 1, fillOpacity: 0.08, interactive: false }}
          />
        )}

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
