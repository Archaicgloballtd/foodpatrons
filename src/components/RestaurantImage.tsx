"use client";

import { useState } from "react";
import CuisineArt from "./CuisineArt";
import { restaurantPhoto, type PhotoSubject } from "@/lib/foodKind";
import { pictureFit } from "@/lib/pictureFit";

/**
 * A restaurant's picture, filling its parent. Uses the real photo when there is
 * one, otherwise a sample food photo with a visible "Sample photo" label (left
 * off small thumbnails). Falls back to the drawn tile if a picture won't load.
 */
export default function RestaurantImage({
  restaurant,
  width = 640,
  compact = false,
  tagClassName = "bottom-2 right-2",
  className = "",
  eager = false,
}: {
  restaurant: PhotoSubject & { area?: string | null };
  width?: number;
  compact?: boolean;
  tagClassName?: string;
  className?: string;
  eager?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const { src, isSample } = restaurantPhoto(restaurant, width);

  const fit = pictureFit(src);

  if (src === failedSrc) {
    return (
      <CuisineArt cuisine={restaurant.cuisine} name={restaurant.name} area={restaurant.area} compact={compact} />
    );
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary hotlinked URLs, no domain allowlist for MVP */}
      <img
        src={src}
        alt={isSample ? "" : restaurant.name}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailedSrc(src)}
        // A picture that failed before React was listening never fires onError.
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0 && img.loading !== "lazy") setFailedSrc(src);
        }}
        style={fit.style}
        className={`h-full w-full ${fit.className} ${className}`}
      />
      {isSample && !compact && <SampleTag className={`absolute ${tagClassName}`} />}
    </>
  );
}

function SampleTag({ className }: { className: string }) {
  return (
    <span
      title="A picture of this kind of food, not of this restaurant"
      className={`pointer-events-none rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm ${className}`}
    >
      Sample photo
    </span>
  );
}
