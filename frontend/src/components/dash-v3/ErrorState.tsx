"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { DashboardError } from "@/lib/dashboard-api";
import { signOut } from "@/lib/session";
import { DigibotOops, type OopsKind } from "@/components/DigibotOops";

/**
 * One card for every state a section can be in besides "here are your numbers": Digibot with its
 * bubble, one line of what is going on, one sentence of why, and at most one or two ways forward.
 * The card keeps the section's usual height (`minH`), so the page doesn't jump.
 * Calm, not alarming: no red, the brand's ink and indigo.
 */
export function StateCard({
  kind,
  title,
  body,
  children,
  minH = 0,
  size = "md",
  alert = false,
  bare = false,
  className = "",
}: {
  kind: OopsKind;
  title: string;
  body?: ReactNode;
  /** the way forward: one or two buttons or links */
  children?: ReactNode;
  minH?: number;
  /** sm: inside a chart, a list or a panel */
  size?: "sm" | "md";
  alert?: boolean;
  /** no card of its own: it sits inside a section's card */
  bare?: boolean;
  className?: string;
}) {
  return (
    <div
      role={alert ? "alert" : "status"}
      style={{ minHeight: minH || undefined }}
      className={`flex items-center justify-center ${size === "sm" ? "p-4" : bare ? "p-6 sm:p-8" : "dv-surface p-6 sm:p-8"} ${className}`}
    >
      <div className={`flex w-full flex-col items-center text-center ${size === "md" ? "max-w-[420px] gap-4" : "max-w-[320px] gap-3"}`}>
        <DigibotOops kind={kind} className={`h-auto ${size === "md" ? "w-36" : "w-24"}`} />
        <div>
          <p className={`font-semibold ${size === "md" ? "text-[16px] leading-6" : "text-[14px] leading-[22px]"}`}>{title}</p>
          {body && <p className={`mt-1 text-pretty dv-t-2 ${size === "md" ? "text-[14px] leading-[22px]" : "text-[13px] leading-5"}`}>{body}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>}
      </div>
    </div>
  );
}

export const STATE_BTN = "dv-press dv-btn-tonal flex h-11 shrink-0 items-center justify-center gap-2 rounded-[12px] px-5 text-[14px] font-medium";
export const STATE_LINK = "dv-press flex h-11 shrink-0 items-center justify-center rounded-[12px] px-4 text-[14px] font-medium dv-t-primary hover:underline";

/* ------------------------------------------------------------------------------------------------
 * ErrorState: what a section shows when its data didn't arrive. Told apart by the error itself:
 *  - offline (no connection): say so, and try again by itself the moment the connection is back;
 *  - session ended (401): retrying won't help, so the action is signing in again;
 *  - no access (403): this sign-in can't see the account; the way forward is Help, not a retry;
 *  - slow (408/504, or no answer in 20 s): Try again;
 *  - busy (429/503): Try again, held for 30 s so it doesn't add to the queue;
 *  - anything else: Try again, which re-requests only this section.
 * ---------------------------------------------------------------------------------------------- */
const online = {
  subscribe: (cb: () => void) => {
    window.addEventListener("online", cb);
    window.addEventListener("offline", cb);
    return () => {
      window.removeEventListener("online", cb);
      window.removeEventListener("offline", cb);
    };
  },
  get: () => navigator.onLine,
};

export function useOnline() {
  return useSyncExternalStore(online.subscribe, online.get, () => true);
}

export type ErrorKind = "offline" | "session" | "denied" | "slow" | "busy" | "failed";

export function errorKind(error: unknown, isOnline = true): ErrorKind {
  const status = error instanceof DashboardError ? error.status : null;
  if (!isOnline || status === 0) return "offline";
  if (status === 401) return "session";
  if (status === 403) return "denied";
  if (status === 408 || status === 504) return "slow";
  if (status === 429 || status === 503) return "busy";
  return "failed";
}

export const BUSY_WAIT = 30;

export function errorCopy(kind: ErrorKind, what: string) {
  return {
    offline: { title: "You're offline", body: `Reconnect and ${what} loads again by itself. Everything else on the page stays as it is.` },
    session: { title: "Your session has ended", body: `Sign in again to load ${what}. Nothing in your account has changed.` },
    denied: { title: "This sign-in can't see this account", body: `Google Ads didn't give access to ${what}. Ask the account's owner to add your email in Google Ads, or switch accounts from the top bar.` },
    slow: { title: "This is taking longer than usual", body: `Google Ads is slow to answer right now, so ${what} didn't arrive in time. Try again, or come back in a few minutes.` },
    busy: { title: "Lots of requests right now", body: `We're answering a lot of requests at once. ${what[0].toUpperCase() + what.slice(1)} can load again in a moment. Nothing in your account has changed.` },
    failed: { title: `Couldn't load ${what}`, body: "The data didn't come through this time. It's usually brief, and nothing in your account has changed." },
  }[kind];
}

/** Try again, with the arrow turning once per press; for "busy" it counts down first */
export function RetryButton({ onRetry, wait = 0, label = "Try again" }: { onRetry: () => void; wait?: number; label?: string }) {
  const [spin, setSpin] = useState(0);
  const [left, setLeft] = useState(wait);
  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <button
      type="button"
      disabled={left > 0}
      onClick={() => {
        setSpin((s) => s + 1);
        onRetry();
      }}
      className={`${STATE_BTN} disabled:cursor-default disabled:opacity-60`}
    >
      <svg key={spin} viewBox="0 0 16 16" className={`size-4 ${spin ? "dv-err-spin" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13.5 8A5.5 5.5 0 1 1 11.9 4M13.5 2.5V5H11" />
      </svg>
      {left > 0 ? `${label} in ${left}s` : label}
    </button>
  );
}

export function ErrorState({
  what,
  error,
  onRetry,
  minH = 0,
  className = "",
}: {
  /** what didn't load, as a reader would name it: "your trend data" */
  what: string;
  error?: unknown;
  onRetry: () => void;
  minH?: number;
  className?: string;
}) {
  const isOnline = useOnline();
  const kind = errorKind(error, isOnline);

  // back online: fetch again without being asked
  useEffect(() => {
    if (kind !== "offline") return;
    const back = () => onRetry();
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, [kind, onRetry]);

  const copy = errorCopy(kind, what);

  return (
    <StateCard alert kind={kind} title={copy.title} body={copy.body} minH={minH} className={className}>
      {kind === "session" ? (
        <button type="button" onClick={signOut} className={STATE_BTN}>
          Sign in again
        </button>
      ) : kind === "denied" ? (
        <Link href="/dashboard/help" className={STATE_BTN}>
          Get help
        </Link>
      ) : (
        <RetryButton onRetry={onRetry} wait={kind === "busy" ? BUSY_WAIT : 0} />
      )}
    </StateCard>
  );
}
