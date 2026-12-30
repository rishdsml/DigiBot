"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · Pricing (team request 03). Plans and prices are not final, so per the team's
 * direction there are no speculative prices or invented plan names: what every plan includes
 * (from the PRD), what depends on the plan (the limits the team listed), and "Request pricing" /
 * "Book a demo". When plans are confirmed, PLANS can be filled in and the table becomes cards.
 */
const CONTACT_URL = "https://digitalmantra.in/contact-us/";

const INCLUDED = [
  "Google Ads, Meta Ads and ChatGPT Ads in one view",
  "Intelligence dashboard with ranked recommendations",
  "Reporting and Diagnosis agents",
  "Evidence behind every recommendation",
  "Ask questions in plain language",
  "Daily refresh of your data",
];

const DEPENDS: [string, string][] = [
  ["Connected ad accounts", "How many accounts you can analyse"],
  ["Analysis frequency", "How often your accounts are reviewed"],
  ["Historical data", "How far back it looks"],
  ["Reports", "Which reports you receive, and how often"],
  ["WhatsApp updates", "Morning brief and alerts on WhatsApp"],
];

export function Pricing() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-pr]", { autoAlpha: 0, y: 24, duration: 0.7, ease: "power3.out", stagger: 0.1, scrollTrigger: { trigger: root.current, start: "top 72%", once: true } });
        gsap.from("[data-pr-row]", { autoAlpha: 0, x: 12, duration: 0.45, ease: "power3.out", stagger: 0.06, delay: 0.3, scrollTrigger: { trigger: root.current, start: "top 72%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="pricing" aria-labelledby="pricing-title" className="scroll-mt-24 border-t border-line bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <div data-pr className="mx-auto max-w-[640px] text-center">
          <p className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">Pricing</p>
          <h2 id="pricing-title" className="mt-4 text-balance text-h2">
            A plan sized to your accounts.
          </h2>
          <p className="mx-auto mt-5 max-w-[520px] text-body text-ink-muted">
            Pricing depends on how many accounts you connect and how closely you want them watched. Tell us about your advertising and we&rsquo;ll
            recommend the right plan.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-[1fr_1.25fr]">
          <div data-pr className="flex flex-col rounded-[24px] bg-indigo-deep p-8 text-raised">
            <p className="text-small font-medium text-raised/70">Every plan includes</p>
            <ul className="mt-6 flex flex-col gap-3.5">
              {INCLUDED.map((i) => (
                <li key={i} className="flex gap-3 text-body">
                  <svg viewBox="0 0 16 16" className="mt-1 size-4 shrink-0 text-gold" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m3 8.5 3 3 7-7" />
                  </svg>
                  {i}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap gap-3 pt-10">
              <a href={CONTACT_URL} className="btn bg-raised text-indigo-deep hover:bg-butter">
                Request pricing
              </a>
              <a href={CONTACT_URL} className="btn text-raised shadow-[inset_0_0_0_1px_rgb(253_253_254/0.3)] hover:bg-raised/10">
                Book a demo
              </a>
            </div>
          </div>

          <div data-pr className="rounded-[24px] bg-surface p-8">
            <p className="text-small font-medium">What depends on your plan</p>
            <dl className="mt-4">
              {DEPENDS.map(([k, v]) => (
                <div key={k} data-pr-row className="grid gap-1 border-t border-line py-4 sm:grid-cols-[200px_1fr_auto] sm:items-center sm:gap-6">
                  <dt className="text-body font-medium">{k}</dt>
                  <dd className="text-small text-ink-muted">{v}</dd>
                  <dd className="text-caption text-indigo">Set by plan</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 border-t border-line pt-4 text-caption text-ink-muted">Trial and onboarding terms are shared when you request pricing.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
