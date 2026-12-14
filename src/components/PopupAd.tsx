"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { trackAd } from "@/lib/ads";
import { HAS_ACCOUNT_KEY, PROMPT_SEEN_KEY, readFlag } from "@/lib/signupNudge";
import { useSponsored } from "./useSponsored";

const SEEN_KEY = "fp_popup_seen";
const BUTTON = "mt-4 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90";

export default function PopupAd() {
  const [ad] = useSponsored("home_popup");
  const [visible, setVisible] = useState(false);
  const adId = ad?.id;

  useEffect(() => {
    if (!adId || sessionStorage.getItem(SEEN_KEY)) return;
    // A first visit belongs to the sign-up pop-up; never stack two on top of each other.
    if (!readFlag(HAS_ACCOUNT_KEY) && !readFlag(PROMPT_SEEN_KEY)) return;
    const timer = setTimeout(() => {
      setVisible(true);
      trackAd(adId, "impression");
    }, 1500);
    return () => clearTimeout(timer);
  }, [adId]);

  function handleClose() {
    setVisible(false);
    sessionStorage.setItem(SEEN_KEY, "1");
  }

  function handleClick() {
    if (adId) trackAd(adId, "click");
    handleClose();
  }

  return (
    <AnimatePresence>
      {ad && visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Sponsored: ${ad.title}`}
            className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-card shadow-xl"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-foreground shadow"
            >
              <X className="h-4 w-4" />
            </button>
            {ad.image && (
              // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin-provided URLs
              <img src={ad.image} alt={ad.title} className="h-48 w-full object-cover" />
            )}
            <div className="p-5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Sponsored</span>
              <h3 className="mt-1 text-lg font-bold text-foreground">{ad.title}</h3>
              {ad.subtitle && <p className="mt-1 text-sm text-muted-foreground">{ad.subtitle}</p>}
              {ad.href &&
                (ad.href.startsWith("/") ? (
                  <Link href={ad.href} onClick={handleClick} className={BUTTON}>
                    View restaurant
                  </Link>
                ) : (
                  <a href={ad.href} target="_blank" rel="noopener noreferrer sponsored" onClick={handleClick} className={BUTTON}>
                    Learn more
                  </a>
                ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
