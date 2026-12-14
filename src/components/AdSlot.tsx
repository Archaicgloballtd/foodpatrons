"use client";

import { useEffect } from "react";
import Link from "next/link";
import { trackAd, type LiveAd } from "@/lib/ads";

export default function AdSlot({ ad, className }: { ad: LiveAd; className?: string }) {
  useEffect(() => {
    trackAd(ad.id, "impression");
  }, [ad.id]);

  const card = (
    <div className={`overflow-hidden rounded-2xl border border-border bg-card ${className ?? ""}`}>
      {ad.image && (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin-provided URLs
        <img src={ad.image} alt={ad.title} className="h-32 w-full object-cover" />
      )}
      <div className="p-3">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Sponsored</span>
        <p className="mt-0.5 text-sm font-bold text-foreground">{ad.title}</p>
        {ad.subtitle && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{ad.subtitle}</p>}
      </div>
    </div>
  );

  if (!ad.href) return card;
  const click = () => trackAd(ad.id, "click");
  // A restaurant's own page opens here; anything off the site opens in a new tab.
  return ad.href.startsWith("/") ? (
    <Link href={ad.href} className="block" onClick={click}>
      {card}
    </Link>
  ) : (
    <a href={ad.href} target="_blank" rel="noopener noreferrer sponsored" className="block" onClick={click}>
      {card}
    </a>
  );
}
