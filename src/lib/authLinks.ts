// Where emailed sign-in links return to, and plain-language sign-in errors.

const LIVE_ORIGIN = "https://www.foodpatrons.com";

/**
 * The address emailed links should come back to. Supabase only accepts the www
 * form of the live site; given anything else it falls back to a broken address,
 * so both spellings are mapped to the accepted one.
 */
export function siteOrigin(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const { hostname, origin } = window.location;
  return hostname === "foodpatrons.com" || hostname === "www.foodpatrons.com" ? LIVE_ORIGIN : origin;
}

export function isUnconfirmedEmail(message: string): boolean {
  return /email not confirmed/i.test(message);
}

export function friendlyAuthError(message: string): string {
  if (/invalid login credentials/i.test(message)) {
    return "That email and password don't match. Check them, or use “Forgot password?”.";
  }
  if (isUnconfirmedEmail(message)) {
    return "Your email isn't confirmed yet. Open the link we emailed you, or send a new one below.";
  }
  if (/rate limit|too many|security purposes/i.test(message)) {
    return "Too many tries just now. Please wait a few minutes and try again.";
  }
  if (/failed to fetch|network/i.test(message)) {
    return "Can't reach the server. Check your internet connection and try again.";
  }
  return message;
}

/** The error Supabase puts after the # when an emailed link doesn't work. */
export function linkErrorFromHash(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (!params.get("error") && !params.get("error_code")) return null;
  return params.get("error_code") === "otp_expired"
    ? "That email link has expired or was already used."
    : (params.get("error_description") ?? "That email link didn't work.");
}
