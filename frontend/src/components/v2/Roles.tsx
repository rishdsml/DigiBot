"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/**
 * New landing · 11. Role tabs (SITE-COPY.md §11), on Amplemarket's "for your whole team" block:
 * centred heading, a row of role tiles (each with a small product glyph instead of their
 * illustrations), and the selected role's two benefits below. Switching cross-fades.
 */
const ROLES = [
  {
    id: "owners",
    name: "Business owners",
    lead: "Know your money is safe",
    benefits: [
      ["Know your money is safe", "A short brief each morning says whether anything needs you."],
      ["See the return", "What you spent, and what came back, in rupees."],
    ],
    glyph: "₹",
  },
  {
    id: "heads",
    name: "Marketing heads",
    lead: "Decide where budget goes",
    benefits: [
      ["Decide where budget goes", "Ranked recommendations show where money works best."],
      ["Explain results with confidence", "Every number comes with the evidence behind it."],
    ],
    glyph: "↗",
  },
  {
    id: "performance",
    name: "Performance marketers",
    lead: "Find problems sooner",
    benefits: [
      ["Find problems sooner", "Rising costs and stalled conversions are flagged before they add up."],
      ["Skip the reporting", "Ask for any figure instead of building it by hand."],
    ],
    glyph: "⌕",
  },
  {
    id: "agencies",
    name: "Agencies",
    lead: "Bring clients answers",
    benefits: [
      ["Spot problems early", "Ranked recommendations show what needs attention first in a client's account."],
      ["Bring clients answers, not charts", "Problem, evidence and action, ready to share."],
    ],
    glyph: "✦",
  },
];
const TILE_BG = [
  "radial-gradient(80% 90% at 20% 10%, #f3e5ae, transparent 70%), #f4f1e6",
  "radial-gradient(80% 90% at 80% 10%, #cfe1f7, transparent 70%), #eef2f8",
  "radial-gradient(80% 90% at 20% 90%, #d3e8de, transparent 70%), #eef4f1",
  "radial-gradient(80% 90% at 80% 90%, #e4e6f6, transparent 70%), #f0f1f8",
];

export function Roles() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo("[data-role-panel] > *", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08, ease: "power3.out" });
    },
    { dependencies: [active], scope: root },
  );

  const r = ROLES[active];
  return (
    <section ref={root} aria-labelledby="roles-title" className="bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <h2 id="roles-title" className="mx-auto max-w-[680px] text-balance text-center text-[clamp(30px,3.2vw,44px)] leading-[1.1] tracking-[-0.03em]">
          Useful to everyone who answers for the ad budget
        </h2>

        <div className="mt-12 rounded-[28px] bg-surface/60 p-2">
          <div role="tablist" aria-label="Roles" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {ROLES.map((x, i) => (
              <button
                key={x.id}
                role="tab"
                type="button"
                aria-selected={active === i}
                aria-controls="role-panel"
                onClick={() => setActive(i)}
                className={`group rounded-[20px] p-2 text-left transition-[background,box-shadow] duration-300 ${active === i ? "bg-raised shadow-[0_16px_32px_-20px_rgb(43_46_112/0.45)]" : "hover:bg-raised/50"}`}
              >
                <span className="block text-center text-small font-medium">{x.name}</span>
                <span
                  className={`mt-2 grid h-[120px] place-items-center rounded-[14px] text-[44px] transition-opacity duration-300 ${active === i ? "opacity-100" : "opacity-55 group-hover:opacity-80"}`}
                  style={{ background: TILE_BG[i] }}
                >
                  <span className="grid size-16 place-items-center rounded-2xl bg-raised/90 text-[28px] text-indigo shadow-[0_10px_24px_-12px_rgb(43_46_112/0.5)]">{x.glyph}</span>
                </span>
              </button>
            ))}
          </div>

          <div id="role-panel" role="tabpanel" data-role-panel className="grid gap-8 px-6 pb-8 pt-10 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="text-[clamp(24px,2.2vw,30px)] leading-tight tracking-[-0.02em]">{r.lead}</p>
              <a href="#signup" className="btn btn-secondary mt-6">
                Sign up
              </a>
            </div>
            <dl className="grid gap-6 sm:grid-cols-2">
              {r.benefits.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-small font-medium">{k}</dt>
                  <dd className="mt-1.5 text-small text-ink-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
