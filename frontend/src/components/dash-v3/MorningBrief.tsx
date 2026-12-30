"use client";

import { Select } from "./Select";

import { useEffect, useId, useState } from "react";
import { api } from "@/lib/dashboard-api";
import { ACCOUNT } from "@/lib/dashboard-data";
import { Collapse } from "./motion";
import type { Recommendation } from "./Recommendations";

/**
 * Morning brief · settings and a live preview of the WhatsApp message (UI only: nothing is
 * sent and nothing is stored yet). The preview is assembled from this account's own data:
 * yesterday's row of the daily trend, and the recommendations' findings, quoted as sent.
 */
const TIMES = ["07:00", "07:30", "08:00", "08:30", "09:00", "09:30"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
const day = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const inr = (v: number, d = 0) => "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
const dayRange = (on: string[]) => {
  if (on.length === 7) return "every day";
  if (!on.length) return "no days";
  const idx = DAYS.map((d) => on.includes(d));
  const first = idx.indexOf(true);
  const last = idx.lastIndexOf(true);
  const run = idx.slice(first, last + 1).every(Boolean);
  return run && last - first >= 2 ? `${DAYS[first]} to ${DAYS[last]}` : on.join(", ");
};

type Yesterday = { date: string; spend: number; conversions: number; cpa: number };
type Include = { yesterday: boolean; attention: boolean; working: boolean };

export function MorningBrief() {
  const uid = useId();
  const [on, setOn] = useState(true);
  const [time, setTime] = useState("08:00");
  const [days, setDays] = useState<string[]>(DAYS.slice(0, 6));
  const [phone, setPhone] = useState("");
  const [inc, setInc] = useState<Include>({ yesterday: true, attention: true, working: true });
  const [saved, setSaved] = useState(false);
  const [yest, setYest] = useState<Yesterday | null>(null);
  const [recs, setRecs] = useState<Recommendation[]>([]);

  useEffect(() => {
    api.campaignTrends("LAST_7_DAYS").then((d) => {
      const rows = d.trends?.Aggregate?.daily ?? [];
      const r = rows[rows.length - 1];
      if (r) setYest({ date: r.date, spend: r.spend, conversions: r.conversions, cpa: r.cpa });
    }).catch(() => {}); // the preview just leaves out "yesterday" if the figures don't arrive
    const eps = ["spend-efficiency", "zero-conversion-spend", "scale-best-ad"] as const;
    Promise.allSettled(eps.map((e) => api.recommendations[e]("LAST_7_DAYS"))).then((rs) =>
      setRecs(rs.flatMap((r) => (r.status === "fulfilled" ? ((r.value.recommendations ?? []) as Recommendation[]) : []))),
    );
  }, []);

  // any change means the settings on screen are no longer the saved ones
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setSaved(false);
  };
  const attention = recs.filter((r) => r.category !== "SCALE_BEST_AD");
  const working = recs.filter((r) => r.category === "SCALE_BEST_AD");
  const toggleDay = (d: string) => edit(setDays)(days.includes(d) ? days.filter((x) => x !== d) : DAYS.filter((x) => x === d || days.includes(x)));

  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">
      {/* ---------- settings ---------- */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(true);
        }}
        className="dv-surface flex flex-col p-6 sm:p-8"
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="text-[18px] font-semibold leading-6">Daily brief on WhatsApp</h3>
            <p className="dv-d mt-1">What needs a decision, sent before you start work.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Send the morning brief"
            onClick={() => edit(setOn)(!on)}
            className="dv-switch mt-0.5 shrink-0"
          >
            <span />
          </button>
        </div>

        <div className={`dv-brief-fields mt-8 grid gap-8 ${on ? "" : "dv-off"}`} inert={!on}>
          {/* where */}
          <label className="block">
            <span className="dv-k block">WhatsApp number</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => edit(setPhone)(e.target.value)}
              placeholder="Your WhatsApp number"
              className="dv-control mt-2 h-11 w-full !rounded-[14px] px-4 text-[14px] placeholder:text-[var(--dv-text-2)]"
            />
          </label>

          {/* when */}
          <div className="grid gap-6">
            <div className="sm:w-[184px]">
              <span aria-hidden="true" className="dv-k block">Time</span>
              <Select
                label="Time"
                value={time}
                onChange={edit(setTime)}
                options={TIMES.map((t) => ({ value: t, label: clock(t) }))}
                className="mt-2"
              />
            </div>
            <div role="group" aria-labelledby={`${uid}-days`}>
              <span id={`${uid}-days`} className="dv-k block">Days</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DAYS.map((d) => (
                  <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => toggleDay(d)} className="dv-day dv-press">
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* what */}
          <fieldset>
            <legend className="dv-k">Include</legend>
            <div className="mt-2 grid gap-1">
              {(
                [
                  ["yesterday", "Yesterday's spend and conversions"],
                  ["attention", "What needs your attention"],
                  ["working", "What's working"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="dv-check flex min-h-11 cursor-pointer items-center gap-3 rounded-[12px] px-3">
                  <input type="checkbox" checked={inc[k]} onChange={(e) => edit(setInc)({ ...inc, [k]: e.target.checked })} />
                  <span className="text-[14px] leading-5">{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="dv-rule mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
          <p className="dv-d" aria-live="polite">
            {on ? `Sends ${dayRange(days)} at ${clock(time)}.` : "Paused. No brief will be sent."}
          </p>
          <button type="submit" className="dv-press flex h-11 items-center rounded-[12px] bg-indigo px-5 text-[14px] font-medium text-raised shadow-btn">
            {saved ? "Saved" : "Save settings"}
          </button>
        </div>
        <Collapse open={saved}>
          <p className="dv-d pt-3" role="status">Saved on this screen. Sending starts once WhatsApp delivery is connected.</p>
        </Collapse>
      </form>

      {/* ---------- preview ---------- */}
      <figure aria-labelledby={`${uid}-cap`} className="dv-surface dv-phone flex flex-col overflow-hidden">
        <div className="dv-rule flex items-center gap-3 border-b bg-raised px-5 py-4">
          <span aria-hidden="true" className="dv-mark grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold">D</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold leading-5">DigitalMantra</span>
            <span className="dv-d block">WhatsApp</span>
          </span>
          <span id={`${uid}-cap`} className="dv-chip rounded-full px-3 py-1 text-[12px] leading-4">Preview</span>
        </div>

        <div className={`dv-chat flex flex-1 flex-col justify-end p-5 ${on ? "" : "dv-off"}`}>
          <div className="dv-bubble dv-msg-in max-w-[94%] self-start">
            <p className="text-[14px] font-semibold leading-5">Good morning. Here is today&apos;s brief for {ACCOUNT.name}.</p>

            <Collapse open={inc.yesterday && !!yest}>
              {yest && (
                <div className="pt-3">
                  <p className="dv-k !text-[13px]">Yesterday, {day(yest.date)}</p>
                  <p className="mt-0.5 text-[14px] leading-5">
                    {inr(yest.spend)} spent · {yest.conversions} conversions · {inr(yest.cpa, 2)} per conversion
                  </p>
                </div>
              )}
            </Collapse>

            <Collapse open={inc.attention && attention.length > 0}>
              <div className="pt-3">
                <p className="dv-k !text-[13px]">
                  {attention.length} {attention.length === 1 ? "thing needs" : "things need"} your attention
                </p>
                <ol className="mt-1 grid gap-1.5">
                  {attention.map((r, i) => (
                    <li key={r.category} className="flex gap-2 text-[14px] leading-5">
                      <span className="dv-t-accent tabular-nums">{i + 1}.</span>
                      <span>{r.summary.finding}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </Collapse>

            <Collapse open={inc.working && working.length > 0}>
              <div className="pt-3">
                <p className="dv-k !text-[13px]">What&apos;s working</p>
                {working.map((r) => (
                  <p key={r.category} className="mt-1 text-[14px] leading-5">{r.summary.finding}</p>
                ))}
              </div>
            </Collapse>

            <p className="dv-rule mt-3 border-t pt-2.5 text-[14px] font-medium dv-t-primary">Open the dashboard</p>
            <p className="mt-1 flex items-center justify-end gap-1 text-[11px] leading-4 dv-t-2">
              <span className="tabular-nums">{clock(time)}</span>
              <span aria-hidden="true" className="dv-ticks">✓✓</span>
            </p>
          </div>
        </div>
        <figcaption className="dv-rule border-t bg-raised px-5 py-3 dv-d">Built from this account&apos;s data. Nothing is sent yet.</figcaption>
      </figure>
    </div>
  );
}
