"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { KEY_POINTS } from "@/lib/security-copy";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · 04 Data Security & Google Ads Access (Website Improvements, High-Priority Additions).
 * The landing keeps to what builds trust at a glance: how the connection works, then three key points.
 * The full answers (storage, access, retention, disconnect and delete) live in the dashboard's
 * Profile & Settings. Wording and sources: lib/security-copy.ts.
 */

// The connection, as the team's documents describe it (account and history selection are left out:
// the PRD has them, the live sign-in flow doesn't yet).
const STEPS = [
  { n: "01", t: "Sign in with Google", b: "You connect through Google's own sign-in. We never ask for your Google password." }, // [prd §4, faq Q04/Q10]
  { n: "02", t: "Your account is linked", b: "Your Ad account is tied to your sign-in. Every request for its data has to carry that sign-in." }, // [contract]
  { n: "03", t: "Your history is synced", b: "Its performance data is retrieved, cleaned and stored, so every figure comes from one consistent source." }, // [prd §2.1]
  { n: "04", t: "The agents get to work", b: "They analyse the data and recommend what to change, in your dashboard. You decide what to apply." }, // [prd §2.4; faq Q06]
];

export function Trust() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const st = { trigger: root.current, start: "top 70%", once: true };
        gsap.from("[data-sec-head] > *", { y: 20, duration: 0.7, ease: "power3.out", stagger: 0.08, scrollTrigger: st });
        gsap.from("[data-sec-rail]", { scaleX: 0, transformOrigin: "left center", duration: 1.2, ease: "power2.inOut", delay: 0.3, scrollTrigger: st });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="security" aria-labelledby="trust-title" className="scroll-mt-24 bg-indigo-deep py-section text-raised">
      <div className="mx-auto max-w-[1104px] px-6">
        <div data-sec-head className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <p className="text-caption font-medium uppercase tracking-[0.08em] text-raised/55">Security and access</p>
            <h2 id="trust-title" className="mt-4 max-w-[520px] text-balance text-h2">
              Your accounts, your control.
            </h2>
          </div>
          <p className="max-w-[460px] text-body text-raised/65">
            How your ad account is connected, where its data goes and who can reach it. Built for brands and agencies that look after
            sensitive advertising accounts.
          </p>
        </div>

        {/* the connection, four steps on a rail */}
        <div className="relative mt-12">
          <span data-sec-rail aria-hidden="true" className="absolute left-0 right-0 top-[19px] hidden h-px bg-gradient-to-r from-gold/70 via-raised/25 to-raised/10 md:block" />
          <ol className="grid gap-8 md:grid-cols-4 md:gap-6">
            {STEPS.map((s) => (
              <li key={s.n} className="relative">
                <span className="relative grid size-10 place-items-center rounded-full bg-indigo-deep text-caption font-medium tabular-nums text-gold shadow-[0_0_0_1px_rgb(208_174_62/0.6)]">
                  {s.n}
                </span>
                <h3 className="mt-5 text-[19px] font-medium tracking-[-0.01em]">{s.t}</h3>
                <p className="mt-2 text-small text-raised/60">{s.b}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* the key points; the full answers are in Profile & Settings once signed in */}
        <div className="mt-16 border-t border-raised/15 pt-10">
          <ul className="grid gap-8 md:grid-cols-3 md:gap-6">
            {KEY_POINTS.map((x) => (
              <li key={x.t}>
                <h3 className="text-[19px] font-medium tracking-[-0.01em]">{x.t}</h3>
                <p className="mt-2 text-small text-raised/60">{x.b}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-small text-raised/55">
            Once you&apos;re signed in, the full detail on storage and access is in Profile &amp; Settings, under Data and security.
          </p>
        </div>
      </div>
    </section>
  );
}
