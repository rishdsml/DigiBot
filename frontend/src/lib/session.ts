"use client";

import { useSyncExternalStore } from "react";
import { SIGNUP_URL } from "@/lib/site";

/**
 * The sign-in session: the dashboard API token /signup stores in localStorage ("token").
 * Leaving the dashboard (the logo, a landing link) never clears it; only signing out would.
 */
export const TOKEN_KEY = "token";
/** The signed-in email, as the sign-in response returned it (shown in the profile menu). */
export const EMAIL_KEY = "dm-email";
/**
 * How this session signed in: "google" or "email". A Google sign-in asks for read-only Google Ads
 * access in the same consent, so the connect step doesn't ask for Google again.
 */
export const VIA_KEY = "dm-signed-in-with";
export const DASHBOARD_URL = "/dashboard";

/** Ends the session on this device: the token and the email go, then sign-in. */
export function signOut() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
  localStorage.removeItem(VIA_KEY);
  window.location.replace(SIGNUP_URL);
}

/** The signed-in email, or null (older sessions signed in before it was stored). */
export function useSessionEmail() {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(EMAIL_KEY), () => null);
}

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/** True once the page knows a session exists (false on the server and the first paint). */
export function useSignedIn() {
  return useSyncExternalStore(subscribe, () => !!localStorage.getItem(TOKEN_KEY), () => false);
}

/** Every "Sign up" action: signed in, it goes back to the dashboard instead. */
export function useAccountAction(signUpLabel = "Sign Up") {
  return { href: SIGNUP_URL, label: signUpLabel };
}
