/**
 * The only place the dashboard gets data from. Components call these functions and never `fetch`
 * directly. Until the backend exists they return the contract's sample JSON; set
 * NEXT_PUBLIC_USE_MOCK=false (with NEXT_PUBLIC_API_URL) to call the real endpoints, whose shapes
 * are identical.
 */
import {
  MOCK_CAMPAIGN_TRENDS,
  MOCK_PRIMARY_KPIS,
  MOCK_SCALE_BEST_AD,
  MOCK_SECONDARY_KPIS,
  MOCK_SPEND_ANALYSIS,
  MOCK_SPEND_EFFICIENCY,
  MOCK_ZERO_CONVERSION_SPEND,
} from "./mock-dashboard";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RecResponse = { recommendations: any[] };

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms)); // lets the loading state show, as a real request would

/** A failed request. `status` 0 means it never reached the server (offline, network). */
export class DashboardError extends Error {
  constructor(public path: string, public status: number) {
    super(`${path} ${status}`);
  }
}

/**
 * Development only: make requests fail to see the error states. In the browser console:
 * localStorage.setItem("dm-fail", "campaigntrends") (a path fragment, "all", or "chat" for Digibot),
 * with a status: ":0" offline, ":401" session ended, ":403" no access, ":408" slow, ":429" busy,
 * e.g. "all:401"; none means 500. Then reload. Remove the key to stop.
 */
export function devFailure(path: string): DashboardError | null {
  if (process.env.NODE_ENV !== "development") return null;
  const rule = localStorage.getItem("dm-fail");
  if (!rule) return null;
  const [what, status] = rule.split(":");
  return what === "all" || path.includes(what) ? new DashboardError(path, Number(status ?? 500)) : null;
}

/**
 * Development only: see the empty states (a new account, a quiet period). In the browser console:
 * localStorage.setItem("dm-empty", "all") (or a path fragment), then reload. Lists come back empty,
 * figures zero, and the account has no campaigns. Remove the key to stop.
 */
export function devEmpty(path: string) {
  if (process.env.NODE_ENV !== "development") return false;
  const rule = localStorage.getItem("dm-empty");
  return !!rule && (rule === "all" || path.includes(rule));
}

function emptied(v: unknown, key = ""): unknown {
  if (key === "trends") return {};
  if (Array.isArray(v)) return [];
  if (typeof v === "number") return 0;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, emptied(x, k)]));
  return v;
}

/** no answer in this long: the request is dropped and the section says it's slow (408) */
const TIMEOUT_MS = 20_000;

async function get<T>(path: string, dateRange: string, mock: T): Promise<T> {
  const fail = devFailure(path);
  // Only the dashboard reads real data. The landing page and /clips always show the sample.
  const sample = USE_MOCK || !window.location.pathname.startsWith("/dashboard");
  if (sample || fail) {
    await wait();
    if (fail) throw fail;
    return (devEmpty(path) ? emptied(mock) : structuredClone(mock)) as T;
  }
  const token = localStorage.getItem("token");
  let r: Response;
  try {
    r = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard/${path}?date_range=${dateRange}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new DashboardError(path, e instanceof DOMException && e.name === "TimeoutError" ? 408 : 0);
  }
  if (!r.ok) throw new DashboardError(path, r.status);
  return r.json();
}

export const api = {
  primaryKpis: (range: string) => get("primarykpis", range, MOCK_PRIMARY_KPIS),
  secondaryKpis: (range: string) => get("secondarykpis", range, MOCK_SECONDARY_KPIS),
  campaignTrends: (range: string) => get("campaigntrends", range, MOCK_CAMPAIGN_TRENDS),
  spendAnalysis: (range: string) => get("spendanalysis", range, MOCK_SPEND_ANALYSIS),
  // The three recommendation endpoints return differently shaped evidence; the components own the typing.
  recommendations: {
    "spend-efficiency": (range: string) => get<RecResponse>("recommendations/spend-efficiency", range, MOCK_SPEND_EFFICIENCY as RecResponse),
    "scale-best-ad": (range: string) => get<RecResponse>("recommendations/scale-best-ad", range, MOCK_SCALE_BEST_AD as RecResponse),
    "zero-conversion-spend": (range: string) => get<RecResponse>("recommendations/zero-conversion-spend", range, MOCK_ZERO_CONVERSION_SPEND as RecResponse),
  },
};