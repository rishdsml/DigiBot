/**
 * Sign-in and data sync, against our FastAPI backend.
 * POST /auth/signup returns the account summary and the token the dashboard sends as
 * `Authorization: Bearer <token>`. POST /sync pulls fresh ad data (takes 20–30 seconds).
 */
export const SIGNUP = {
  mode: (process.env.NEXT_PUBLIC_USE_MOCK === "false" ? "backend" : "mock") as "mock" | "backend",
  apiBase: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000",
  dashboardUrl: "/dashboard" as string | null,
};

export type PlatformName = "google" | "meta" | "chatgpt";

export type SignUpResponse = {
  email: string;
  platform: string;
  customer_id: string;
  total_campaigns: number;
  total_ads: number;
  connected: boolean;
  token: string;
};

/** What the backend actually sends back. */
type SignUpWire = {
  display_email: string;
  display_platform: string;
  display_id: string;
  total_campaigns: number;
  total_ads: number;
  connected: boolean;
  token: string;
};

export class ApiError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
  }
}

async function req<T>(path: string, token?: string): Promise<T> {
  const r = await fetch(SIGNUP.apiBase + path, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new ApiError(typeof j.detail === "string" ? j.detail : "Something went wrong. Please try again.", String(r.status));
  }
  return j as T;
}

async function signUp(d: { email?: string; platform?: PlatformName }): Promise<SignUpResponse> {
  const query = new URLSearchParams();
  if (d.email?.trim()) query.set("email", d.email.trim()); // blank: the backend uses its default
  if (d.platform) query.set("platform", d.platform);

  const { display_email, display_platform, display_id, ...rest } = await req<SignUpWire>(`/auth/signup?${query}`);
  return { email: display_email, platform: display_platform, customer_id: display_id, ...rest };
}

export const api = {
  signUp,
  signInWithGoogle: (email: string, platform?: PlatformName) => signUp({ email, platform }),
  sync: (token: string) => req<{ status: string }>("/sync", token),
};

export const isMock = false;