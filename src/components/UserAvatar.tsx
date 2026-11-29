"use client";

import { useState } from "react";

/** A user's round profile photo, falling back to their initials. */
export default function UserAvatar({
  url,
  initials,
  className = "",
}: {
  url: string | null;
  initials: string;
  className?: string;
}) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-bold text-secondary-foreground ${className}`}
    >
      {url && url !== brokenUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- already resized to a small square before upload
        <img src={url} alt="" className="h-full w-full object-cover" onError={() => setBrokenUrl(url)} />
      ) : (
        initials
      )}
    </span>
  );
}
