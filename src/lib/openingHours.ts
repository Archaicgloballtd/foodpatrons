// Whether a restaurant is open right now, in Dhaka time, from its listed hours.
// Answers null ("we don't know") rather than guessing when the hours are blank
// or written in a form we can't read with certainty.
import { useSyncExternalStore } from "react";

const TIME = "(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)";
// One time range for every day, e.g. "12:00 PM – 11:00 PM daily".
const EVERY_DAY = new RegExp(
  `^(?:daily:?\\s*|every ?day:?\\s*|mon\\s*[–-]\\s*sun:?\\s*)?${TIME}\\s*(?:–|—|-|to)\\s*${TIME}(?:\\s*,?\\s*\\(?(?:daily|every ?day)\\)?)?$`,
  "i",
);

const DHAKA_OFFSET_MINUTES = 6 * 60; // Bangladesh has no daylight saving.

function minutes(hour: string, minute: string | undefined, half: string): number {
  return ((Number(hour) % 12) + (half.toLowerCase() === "pm" ? 12 : 0)) * 60 + Number(minute ?? 0);
}

export function openNow(hours: string | null, listedOpen: boolean, now = new Date()): boolean | null {
  // Switched off by the restaurant or an admin.
  if (!listedOpen) return false;
  const match = hours?.trim().replace(/\./g, "").match(EVERY_DAY);
  if (!match) return null;

  const opens = minutes(match[1], match[2], match[3]);
  const closes = minutes(match[4], match[5], match[6]);
  const time = (now.getUTCHours() * 60 + now.getUTCMinutes() + DHAKA_OFFSET_MINUTES) % (24 * 60);
  // A closing time at or before opening means it runs past midnight.
  return closes <= opens ? time >= opens || time < closes : time >= opens && time < closes;
}

const noSubscription = () => () => {};

/** openNow for rendering: unknown on the server, so cached pages never show a stale answer. */
export function useOpenNow(restaurant: { opening_hours: string | null; is_open: boolean }): boolean | null {
  return useSyncExternalStore(
    noSubscription,
    () => openNow(restaurant.opening_hours, restaurant.is_open),
    () => null,
  );
}
