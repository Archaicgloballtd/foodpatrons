"use client";

import { useEffect, useState, type RefObject } from "react";
import { useAnimationControls, useReducedMotion } from "motion/react";

const RESTING_SHADOW = "0px 0px 0px 0px rgba(238, 201, 124, 0), 0px 6px 18px 0px rgba(207, 107, 79, 0.18)";
const GLOW_SHADOW = "0px 0px 0px 7px rgba(238, 201, 124, 0.45), 0px 16px 44px 4px rgba(207, 107, 79, 0.3)";

const EXAMPLES = ["Gulshan best rated", "Pizza in Banani", "Cafes in Dhanmondi", "Biryani in Uttara"];

const FIRST_POP_MS = 1400;
const BETWEEN_POPS_MS = 6000;
// Enough to be noticed without becoming a nuisance.
const MAX_POPS = 4;

/**
 * Draws the eye to a search bar: it swells, bounces and settles back a few
 * times, while example searches type themselves into it. Both stop for good as
 * soon as the visitor uses it, and neither runs for people who ask for reduced
 * motion.
 */
export function useSearchAttention(ref: RefObject<HTMLElement | null>, engaged: boolean) {
  const controls = useAnimationControls();
  const reduceMotion = useReducedMotion();
  const [typed, setTyped] = useState<string | null>(null);

  useEffect(() => {
    controls.start({
      opacity: 1,
      scale: 1,
      y: 0,
      boxShadow: RESTING_SHADOW,
      transition: { duration: engaged ? 0.2 : 0.4 },
    });
  }, [controls, engaged]);

  useEffect(() => {
    if (engaged || reduceMotion) return;
    let pops = 0;
    let timer: ReturnType<typeof setTimeout>;

    function pop() {
      const box = ref.current?.getBoundingClientRect();
      // Wait while it's off screen, the tab is hidden or a pop-up covers it.
      const visible =
        box && box.bottom > 0 && box.top < window.innerHeight && !document.hidden && !document.querySelector('[role="dialog"]');
      if (visible) {
        // Phones have little room either side, so it grows less there.
        const big = window.innerWidth < 640 ? 1.06 : 1.16;
        controls.start({
          scale: [1, big, 0.96, 1.05, 1],
          y: [0, -14, 3, -4, 0],
          boxShadow: [RESTING_SHADOW, GLOW_SHADOW, GLOW_SHADOW, GLOW_SHADOW, RESTING_SHADOW],
          transition: { duration: 1.15, times: [0, 0.3, 0.55, 0.78, 1], ease: "easeInOut" },
        });
        pops++;
      }
      if (pops < MAX_POPS) timer = setTimeout(pop, BETWEEN_POPS_MS);
    }

    timer = setTimeout(pop, FIRST_POP_MS);
    return () => clearTimeout(timer);
  }, [controls, engaged, reduceMotion, ref]);

  useEffect(() => {
    if (engaged || reduceMotion) return;
    let example = 0;
    let length = 0;
    let timer: ReturnType<typeof setTimeout>;

    function type() {
      const text = EXAMPLES[example];
      length++;
      setTyped(text.slice(0, length));
      if (length < text.length) {
        timer = setTimeout(type, 70);
      } else {
        timer = setTimeout(() => {
          example = (example + 1) % EXAMPLES.length;
          length = 0;
          type();
        }, 2200);
      }
    }

    timer = setTimeout(type, 900);
    return () => clearTimeout(timer);
  }, [engaged, reduceMotion]);

  return {
    controls,
    restingShadow: RESTING_SHADOW,
    placeholder: !engaged && !reduceMotion && typed ? `Try “${typed}”` : "Search food, restaurant, or area",
  };
}
