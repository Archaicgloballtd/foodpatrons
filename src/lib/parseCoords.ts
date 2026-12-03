// Reads a map position out of what an admin is likely to paste: a Google Maps
// link from the address bar, or "23.7947, 90.4143".

export type Position = { latitude: number; longitude: number };

const NUMBER = "(-?\\d{1,3}\\.\\d{3,})";
const PATTERNS = [
  // The pin itself, when a place is open in Google Maps.
  new RegExp(`!3d${NUMBER}!4d${NUMBER}`),
  new RegExp(`[?&](?:q|query|destination|ll)=${NUMBER}(?:,|%2C)\\s*${NUMBER}`, "i"),
  // The middle of the map view.
  new RegExp(`@${NUMBER},${NUMBER}`),
  new RegExp(`^\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*$`),
];

export function parsePosition(text: string): Position | null {
  for (const pattern of PATTERNS) {
    const m = text.match(pattern);
    if (!m) continue;
    const latitude = Number(m[1]);
    const longitude = Number(m[2]);
    if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return { latitude, longitude };
  }
  return null;
}
