"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { MILESTONES } from "@/lib/milestones";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * New landing · 5. Milestones (SITE-COPY.md §5), as the previous version's editorial stats
 * strip: one quiet centred line, four equal columns with thin dividers, large indigo figures.
 * Figures come from lib/milestones.ts (client-supplied). Numbers count up once when filled;
 * empty slots show a dash, with a "Figure from client" tag in development only.
 */
const DEV = process.env.NODE_ENV === "development";

export function Proof() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const st = { trigger: root.current, start: "top 78%", once: true };
        gsap.from("[data-ms]", { autoAlpha: 0, y: 18, duration: 0.7, ease: "power3.out", stagger: 0.1, scrollTrigger: st });
        gsap.from("[data-ms-rule]", { scaleY: 0, transformOrigin: "top", duration: 0.7, ease: "power2.out", stagger: 0.1, delay: 0.2, scrollTrigger: st });
        // count up the leading number in each filled value ("1,200+" → 0 … 1,200+)
        root.current!.querySelectorAll<HTMLElement>("[data-ms-value]").forEach((el) => {
          const raw = el.dataset.msValue!;
          const m = raw.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);
          if (!m) return;
          const target = parseFloat(m[2].replace(/,/g, ""));
          const dec = (m[2].split(".")[1] ?? "").length;
          const o = { v: 0 };
          gsap.to(o, {
            v: target,
            duration: 1.4,
            ease: "power3.out",
            scrollTrigger: st,
            onUpdate: () => (el.textContent = m[1] + o.v.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3]),
            onComplete: () => (el.textContent = raw),
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="proof-title" className="bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <h2 id="proof-title" className="text-center text-small text-ink-muted">
          Built inside an agency that manages advertising every day
        </h2>
        <dl className="mx-auto mt-10 grid grid-cols-2 gap-y-12 lg:grid-cols-4">
          {MILESTONES.map((m, i) => (
            <div key={m.label} data-ms className="relative flex flex-col items-center px-4 text-center">
              {i > 0 && <span data-ms-rule aria-hidden="true" className={`absolute left-0 top-0 h-full w-px bg-line ${i === 2 ? "hidden lg:block" : ""}`} />}
              <dd className="order-1 text-h1 tabular-nums text-indigo-deep">
                {m.value ? <span data-ms-value={m.value}>{m.value}</span> : <span className="text-ink/20">—</span>}
              </dd>
              <dt className="order-2 mt-4 max-w-[200px] text-small text-ink-muted">{m.label}</dt>
              {DEV && !m.value && <span className="order-3 mt-2 rounded-full bg-butter/70 px-2 py-0.5 text-[10px] text-gold-text">Figure from client</span>}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
