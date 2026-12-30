/**
 * Account actions from the dashboard's profile menu: sync now, disconnect the ad account, delete
 * the DigitalMantra account, and connect an ad account (the connect step after sign-in).
 *
 * "Sync now" calls the backend (POST /sync). The others don't exist in the backend yet; until they
 * do, the mock answers after a short wait. Their paths below are proposals, not a contract.
 *
 * Development: localStorage "dm-fail" = "disconnect", "delete" or "connect" (with ":status",
 * as in dashboard-api.ts) makes that action fail, to see its error copy.
 */
import { devEmpty, devFailure, DashboardError } from "./dashboard-api";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Platform = "google-ads" | "meta-ads" | "chatgpt-ads";

/**
 * How each platform gives access and lists its accounts (researched 23–24 Dec 2026; confirm with the backend team):
 * - Google Ads (access "google"): Google sign-in with the Google Ads scope (OAuth consent). Then
 *   CustomerService.ListAccessibleCustomers returns the Customer IDs the person can reach (10 digits,
 *   123-456-7890); a manager account's client accounts come from a `customer_client` query.
 *   Signing in to DigitalMantra with Google is not enough by itself: the Ads scope is its own consent,
 *   and an email sign-in has no Google account at all.
 * - Meta Ads (access "facebook"): a separate Facebook Login (people sign in to us with Google or email).
 *   Ad accounts are `act_` + digits, from the user's ad accounts edge, or a business portfolio's
 *   `/<business_id>/owned_ad_accounts` and `client_ad_accounts`; they're grouped by business portfolio.
 * - ChatGPT Ads (access "key"): OpenAI's Ads API docs (developers.openai.com/ads) say "Each Ads API key
 *   is scoped to one ad account", created in Ads Manager settings, bearer auth, kept server-side.
 *   `GET /ad_account` returns the account the key belongs to (IDs like `adacct_123`). So there is no
 *   list to choose from: the person pastes a key and we show the one account it opens. The OpenAPI spec
 *   also names an "Ads OAuth" scheme for partners; its flow isn't documented yet, so it isn't used here.
 */
export type Access = "google" | "facebook" | "key";
export const PLATFORMS: { id: Platform; label: string; idLabel: string; access: Access; how: string }[] = [
  { id: "google-ads", label: "Google Ads", idLabel: "Customer ID", access: "google", how: "Sign in with Google and allow read-only access. Your Customer IDs are listed next." },
  { id: "meta-ads", label: "Meta Ads", idLabel: "Ad account ID", access: "facebook", how: "Log in with Facebook. Your ad accounts are listed next, by business portfolio." },
  { id: "chatgpt-ads", label: "ChatGPT Ads", idLabel: "Ad account ID", access: "key", how: "Paste an Ads API key from ChatGPT Ads Manager. Each key opens one ad account." },
];

export const platformOf = (p: Platform) => PLATFORMS.find((x) => x.id === p)!;

/**
 * One account the sign-in can reach. `manager`: the Google Ads manager account it sits under, if any;
 * `business`: the Meta business portfolio it belongs to, if any.
 */
export type AdAccount = { id: string; name: string; manager?: string; business?: string };

export type ConnectResult = { customer_id: string; total_campaigns: number; total_ads: number };

// the one account this demo connects
const SAMPLE_ACCOUNTS: Record<Platform, AdAccount[]> = {
  "google-ads": [{ id: "773-190-2845", name: "Admin" }],
  "meta-ads": [{ id: "7731902845", name: "Admin" }],
  "chatgpt-ads": [{ id: "7731902845", name: "Admin" }],
};

/** Shown in the profile menu and kept between visits: when this browser last synced the account */
export const LAST_SYNC_KEY = "dm-last-sync";

async function call<T>(path: string, method: string, body: unknown, mock: () => T, ms = 1200): Promise<T> {
  const fail = devFailure(path);
  if (USE_MOCK || fail) {
    await new Promise((r) => setTimeout(r, ms));
    if (fail) throw fail;
    return mock();
  }
  let r: Response;
  try {
    r = await fetch(`${BASE}${path}`, {
      method,
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
  } catch (e) {
    throw new DashboardError(path, e instanceof DOMException && e.name === "TimeoutError" ? 408 : 0);
  }
  if (!r.ok) throw new DashboardError(path, r.status);
  return r.status === 204 ? (undefined as T) : r.json();
}

export const accountApi = {
  /** pull the latest ad data now; takes 20–30 seconds */
  sync: async () => {
    let r: Response;
    try {
      r = await fetch(`${BASE}/sync`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        signal: AbortSignal.timeout(60_000),
      });
    } catch (e) {
      throw new DashboardError("/sync", e instanceof DOMException && e.name === "TimeoutError" ? 408 : 0);
    }
    if (!r.ok) throw new DashboardError("/sync", r.status);
    return { synced_at: new Date().toISOString() };
  },
  /** stop syncing this ad account; nothing changes in the ad account itself */
  disconnect: (customerId: string) => call("/account/disconnect", "POST", { customer_id: customerId }, () => ({})),
  /** delete the DigitalMantra account */
  remove: () => call("/account/delete", "DELETE", null, () => ({}), 1500),
  /** the accounts this sign-in can reach on a platform, to choose from ("dm-empty" = "accounts" shows none) */
  accounts: (platform: Platform) =>
    call<AdAccount[]>(`/accounts/${platform}`, "GET", null, () => (devEmpty("accounts") ? [] : SAMPLE_ACCOUNTS[platform]), 1100),
  /** Google or Facebook consent (the platform's own window); resolves once access is granted */
  authorize: (platform: Platform) => call(`/accounts/${platform}/authorize`, "POST", null, () => ({}), 1300),
  /** ChatGPT Ads: check a pasted Ads API key and return the one ad account it opens */
  checkKey: (key: string) => call<AdAccount>("/accounts/chatgpt-ads/key", "POST", { key }, () => SAMPLE_ACCOUNTS["chatgpt-ads"][0], 1200),
  /** connect one ad account by platform and its account ID */
  connect: (platform: Platform, customerId: string) =>
    call<ConnectResult>("/account/connect", "POST", { platform, customer_id: customerId }, () => ({ customer_id: customerId, total_campaigns: 25, total_ads: 120 }), 1600),
};

/** 1234567890 or 123 456 7890 → 123-456-7890; null when it isn't ten digits */
export function formatCustomerId(v: string) {
  const d = v.replace(/\D/g, "");
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : null;
}