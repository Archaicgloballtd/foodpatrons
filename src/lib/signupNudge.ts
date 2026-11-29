"use client";

import { useEffect, useState } from "react";

/** Set once someone has been signed in on this device. */
export const HAS_ACCOUNT_KEY = "fp_has_account";
/** Set once the first-visit sign-up pop-up has been shown, so it never nags. */
export const PROMPT_SEEN_KEY = "fp_signup_prompt_seen";

const OPEN_EVENT = "fp:open-signup";
const FLAG_EVENT = "fp:flag-change";

export function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function setFlag(key: string) {
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // Storage can be blocked (private mode); the nudge just won't be remembered.
  }
  window.dispatchEvent(new Event(FLAG_EVENT));
}

export function openSignup() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenSignup(handler: () => void): () => void {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}

/** `null` until the browser has been checked. */
export function useHasAccount(): boolean | null {
  const [hasAccount, setHasAccount] = useState<boolean | null>(null);

  useEffect(() => {
    const read = () => setHasAccount(readFlag(HAS_ACCOUNT_KEY));
    read();
    window.addEventListener(FLAG_EVENT, read);
    return () => window.removeEventListener(FLAG_EVENT, read);
  }, []);

  return hasAccount;
}
