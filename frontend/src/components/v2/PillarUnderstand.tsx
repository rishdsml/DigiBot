"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Chapter } from "./Chapter";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · 7. Pillar 2 · Understand your business (SITE-COPY.md §7). Stage: the account
 * profile building itself from the account's history (PRD §2, Contextual Agent example), each
 * row writing in after a short "reading" step, ending on "Profile ready".
 */
const PROFILE: [string, string][] = [
  ["Objective", "Generate enquiries. A result is a form submission or a phone call."],
  ["Setup", "3 active campaigns, each with its own daily budget."],
  ["A normal day", "About ₹15,000 spent, 43 conversions, ₹350 per conversion."],
  ["Patterns", "Activity is highest in the second quarter of the year."],
  ["Data confidence", "90 days of history. Tracking appears reliable."],
];

function Profile() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 72%", once: true }, delay: 0.3 });
        tl.from("[data-pf-scan]", { scaleX: 0, transformOrigin: "left center", duration: 1.4, ease: "power1.inOut" }, 0);
        gsap.utils.toArray<HTMLElement>("[data-pf-row]").forEach((row, i) => {
          const at = 0.35 + i * 0.32;
          tl.from(row.querySelector("[data-pf-k]"), { autoAlpha: 0, x: -8, duration: 0.3 }, at);
          tl.from(row.querySelector("[data-pf-v]"), { autoAlpha: 0, clipPath: "inset(0 100% 0 0)", duration: 0.5, ease: "power2.out" }, at + 0.08);
          tl.from(row.querySelector("[data-pf-tick]"), { scale: 0, duration: 0.3, ease: "back.out(3)" }, at + 0.45);
        });
        tl.to("[data-pf-reading]", { autoAlpha: 0, duration: 0.2 }, 2.2).from("[data-pf-ready]", { autoAlpha: 0, scale: 0.85, duration: 0.35, ease: "back.out(2.5)" }, 2.25);
      });
      mm.add("(prefers-reduced-motion: reduce)", () => gsap.set("[data-pf-reading]", { autoAlpha: 0 }));
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="overflow-hidden rounded-t-[20px] bg-raised text-left shadow-[0_0_0_1px_rgb(255_255_255/0.7),0_40px_80px_-40px_rgb(43_46_112/0.45)]">
      <div className="flex items-center gap-3 border-b border-line px-6 py-4">
        <span className="grid size-8 place-items-center rounded-[30%] bg-indigo text-raised">
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            <circle cx="8" cy="6" r="2.6" />
            <path d="M3 13.5c.8-2.4 2.8-3.6 5-3.6s4.2 1.2 5 3.6" />
          </svg>
        </span>
        <div>
          <p className="text-small font-medium">Business profile · Northfield Institute</p>
          <p className="text-caption text-ink-muted">Read before every recommendation and answer</p>
        </div>
        <span className="ml-auto grid text-caption [&>*]:col-start-1 [&>*]:row-start-1 [&>*]:justify-self-end">
          <span data-pf-reading className="flex items-center gap-1.5 text-ink-muted">
            <span className="onb-spinner !size-3" />
            Reading 90 days of history
          </span>
          <span data-pf-ready className="badge badge-stable">Profile ready</span>
        </span>
      </div>
      <div className="relative h-0.5 bg-surface">
        <span data-pf-scan className="absolute inset-0 bg-gradient-to-r from-indigo/50 to-gold" />
      </div>
      <dl className="px-6 pb-10 pt-2">
        {PROFILE.map(([k, v]) => (
          <div key={k} data-pf-row className="grid grid-cols-[150px_1fr_auto] items-start gap-4 border-b border-line py-4 text-small last:border-0">
            <dt data-pf-k className="text-ink-muted">
              {k}
            </dt>
            <dd data-pf-v className="font-medium">
              {v}
            </dd>
            <dd data-pf-tick className="grid size-5 place-items-center rounded-full bg-mint text-mint-text">
              <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function PillarUnderstand() {
  return (
    <Chapter
      id="understand"
      eyebrow="Understand your business"
      title="Advice that starts with your business, not an average"
      body="₹350 per enquiry can be excellent for one business and worrying for another. So before it says anything, it studies your account and builds a profile of how your business normally performs. Every recommendation and every answer is measured against that."
      stats={[
        ["Your history", "learned first"],
        ["Always current", "updated as new data arrives"],
      ]}
      stageBg="radial-gradient(70% 90% at 90% 0%, rgba(243,229,174,0.95), transparent 65%), radial-gradient(70% 90% at 5% 100%, rgba(185,207,240,0.95), transparent 65%), linear-gradient(135deg,#f3efe2,#e3e9f4)"
      ask="Is ₹350 per enquiry good for me?"
      stage={<Profile />}
      cards={[
        {
          title: "It knows what counts",
          body: "An enquiry, a call or a sale: it learns what a result means for you.",
          ui: (
            <div className="rounded-xl bg-raised p-4 shadow-[0_12px_28px_-16px_rgb(43_46_112/0.4)]">
              <p className="text-caption text-ink-muted">A result is</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["Form submission", "Phone call"].map((r) => (
                  <span key={r} className="badge bg-indigo/10 text-indigo-deep">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          ),
        },
        {
          title: "It keeps learning",
          body: "As new data comes in, its sense of normal is updated.",
          ui: (
            <div className="rounded-xl bg-raised p-4 shadow-[0_12px_28px_-16px_rgb(43_46_112/0.4)]">
              <p className="text-caption text-ink-muted">Normal cost per conversion</p>
              <svg viewBox="0 0 160 44" className="mt-2 h-11 w-full" fill="none">
                <rect x="0" y="14" width="160" height="16" rx="4" fill="#d3e8de" opacity="0.6" />
                <polyline points="2,24 22,20 42,23 62,19 82,22 102,18 122,21 142,20 158,22" stroke="#373b8b" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
              <p className="text-caption text-ink-muted">Around ₹350 · within the usual range</p>
            </div>
          ),
        },
      ]}
      oneLiners={[
        ["Your objective", "What your advertising is meant to achieve."],
        ["Your setup", "How campaigns, budgets and bidding are arranged."],
        ["Your rhythm", "Busy and quiet periods."],
        ["Your data quality", "How much history exists and how reliable the tracking is."],
      ]}
    />
  );
}
