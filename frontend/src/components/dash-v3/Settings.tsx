"use client";

import { useEffect, useRef } from "react";
import { MorningBrief } from "./MorningBrief";
import { signOut, useSessionEmail } from "@/lib/session";
import { TOPICS } from "@/lib/security-copy";

/**
 * Profile & Settings: a sheet over the dashboard (opened from the nav's profile button).
 * Only what exists is shown: the connected account as the data has it, and the morning brief.
 * No invented profile fields (name, email) until the product has them.
 */
export function Settings({
  open, onClose, account, section,
}: {
  open: boolean;
  onClose: () => void;
  account: { name: string; platform: string; customerId?: string | null };
  /** Which part to bring into view on opening: the profile menu's Profile, or notifications' settings link. */
  section?: "profile" | "brief";
}) {
  const panel = useRef<HTMLDivElement>(null);
  const email = useSessionEmail();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    if (section) panel.current?.querySelector(`#set-${section}`)?.scrollIntoView({ block: "start" });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const lock = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = lock;
      prev?.focus();
    };
  }, [open, onClose, section]);

  return (
    <div data-open={open} aria-hidden={!open} className="dv-modal fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-8">
      <div onClick={onClose} className="dv-modal-scrim absolute inset-0" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        inert={!open}
        className="dv-modal-panel relative flex max-h-[calc(100dvh-24px)] w-full max-w-[1104px] flex-col overflow-hidden rounded-t-[24px] bg-[var(--dv-canvas)] outline-none sm:max-h-[calc(100dvh-64px)] sm:rounded-[24px]"
      >
        <header className="dv-rule flex items-center gap-4 border-b bg-raised px-6 py-4 sm:px-8">
          <h2 id="settings-title" className="flex-1 text-[20px] font-semibold leading-7 tracking-[-0.02em]">Profile &amp; Settings</h2>
          <button type="button" onClick={onClose} aria-label="Close settings" className="dv-press grid size-11 place-items-center rounded-[12px] dv-t-2 hover:bg-ink/[0.05] hover:text-ink">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </header>

        <div className="overflow-y-auto overscroll-contain px-4 pb-8 pt-6 sm:px-8 sm:pt-8">
          {/* who is signed in: only what sign-in returned (the email); no invented name or photo */}
          <section aria-labelledby="set-profile" className="scroll-mt-6">
            <h3 id="set-profile" className="scroll-mt-6 text-[16px] font-semibold leading-6">Profile</h3>
            <div className="dv-surface mt-4 flex flex-wrap items-center gap-4 p-5 sm:p-6">
              <span aria-hidden="true" className="dv-mark grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold">{(email?.[0] ?? "?").toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold leading-5">{email ?? "Signed in"}</span>
                <span className="dv-d block">Signed in to DigitalMantra</span>
              </span>
              <button type="button" onClick={signOut} className="btn btn-secondary btn-sm">
                Log out
              </button>
            </div>
          </section>

          {/* connected account, as the data has it */}
          <section aria-labelledby="set-account" className="mt-10">
            <h3 id="set-account" className="text-[16px] font-semibold leading-6">Connected account</h3>
            <div className="dv-surface mt-4 flex items-center gap-4 p-5 sm:p-6">
              <span aria-hidden="true" className="dv-mark grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold">{account.name[0]}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-5">{account.name}</span>
                <span className="dv-d block">{account.platform} · {account.customerId ?? "Customer ID unavailable"}</span>
              </span>
              <span className="dv-chip rounded-full px-3 py-1 text-[12px] leading-4">Connected</span>
            </div>
          </section>

          {/* the full data and security answers; the landing shows only the key points */}
          <section aria-labelledby="set-security" className="mt-10">
            <h3 id="set-security" className="scroll-mt-6 text-[16px] font-semibold leading-6">Data and security</h3>
            <p className="dv-d mt-1">How your Google Ads account is connected, where its data goes and who can reach it.</p>
            <dl className="dv-surface mt-4 px-5 sm:px-6">
              {TOPICS.map((x, i) => (
                <div key={x.t} className={`grid gap-2 py-5 md:grid-cols-[200px_1fr] md:gap-8 ${i ? "dv-rule border-t" : ""}`}>
                  <dt className="text-[14px] font-semibold leading-5">{x.t}</dt>
                  <dd className="max-w-[640px] text-[14px] leading-6 dv-t-2">{x.live}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="set-brief" className="mt-10">
            <h3 id="set-brief" className="scroll-mt-6 text-[16px] font-semibold leading-6">Morning brief</h3>
            <p className="dv-d mt-1">Choose when and what you hear about each morning.</p>
            <MorningBrief />
          </section>
        </div>
      </div>
    </div>
  );
}
