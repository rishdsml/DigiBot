"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import "@/components/dash-v3/dash-v3.css";
import "@/components/v2/feature-art.css";
import { NoiseGradient } from "@/components/NoiseGradient";
import { CARD_GRADIENT } from "@/lib/site";
import { useAccountAction } from "@/lib/session";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Final CTA: one contained card carrying the hero's animated noise gradient.
 * Its own NoiseGradient instance (own canvas + lifecycle; pauses off-screen).
 * A calm zone sits behind the copy so contrast holds while the field moves.
 */
/** Copy is optional: the archived first-draft landing keeps the defaults, the landing (/) passes its own. */
export function Cta({ title = "See what changed in your account, and why.", body = "Connect your Google Ads account and get your first findings once the initial sync is complete.", secondary, ground = "noise" }: { title?: string; body?: string; secondary?: { label: string; href: string }; ground?: "noise" | "blue" | "spend" } = {}) {
  const root = useRef<HTMLElement>(null);
  const action = useAccountAction();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The card settles into place as it arrives (scrubbed, so it reverses).
        gsap.fromTo(
          "[data-cta-card]",
          { y: 64, scale: 0.96 },
          { y: 0, scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top 35%", scrub: 0.6 } },
        );
        gsap.from("[data-cta-reveal]", {
          opacity: 0,
          y: 24,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: "[data-cta-card]", start: "top 65%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="signup" aria-labelledby="cta-title" className="pb-section">
      <div className="wrap">
        <div data-cta-card className="relative isolate overflow-hidden rounded-frame will-change-transform">
          {ground === "spend" ? (
            /* the dashboard's Total Spend glow (dash-v3.css .dv-glow): the same grainy butter-and-cornflower mesh, its lights wandering */
            <div aria-hidden="true" className="dv3 dv-stage absolute inset-0">
              <div className="dv-glow"><i /><i /><i /><s /><b /></div>
            </div>
          ) : ground === "blue" ? (
            /* the new landing's ground: HeroV2's blue fall with its butter glow */
            <div aria-hidden="true" className="absolute inset-0">
              <div className="absolute inset-0" style={{ background: "radial-gradient(70% 90% at 0% 100%, #d3e8de 0%, rgba(211,232,222,0) 70%), radial-gradient(70% 90% at 100% 100%, #a6bde8 0%, rgba(166,189,232,0) 72%), radial-gradient(60% 80% at 100% 0%, #dcdcf0 0%, rgba(220,220,240,0) 70%), #eef2fa" }} />
              <span className="absolute inset-0 opacity-50 mix-blend-overlay" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }} />
              <div className="absolute left-1/2 top-[55%] h-[480px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(243,229,174,0.7), rgba(243,229,174,0) 75%)" }} />
            </div>
          ) : (
          <NoiseGradient
            palette={CARD_GRADIENT.palette}
            scale={CARD_GRADIENT.scale}
            distortion={CARD_GRADIENT.distortion}
            deepAmount={CARD_GRADIENT.deepAmount}
            accentAmount={CARD_GRADIENT.accentAmount}
            calm={{ x: 0.5, y: 0.44, radius: 0.42, amount: 0.75 }}
            pointer={0.5}
            grain={0.85}
            seed={7}
            className="absolute inset-0"
          />
          )}
          <div className="relative flex min-h-cta flex-col items-center justify-center px-6 py-24 text-center sm:px-12">
            <h2 id="cta-title" data-cta-reveal className="max-w-headline text-balance text-h1 text-ink">
              {title}
            </h2>
            <p data-cta-reveal className="mt-6 max-w-prose text-balance text-lede text-ink/70">
              {body}
            </p>
            <div data-cta-reveal className="mt-10 flex flex-wrap justify-center gap-3">
              <a href={action.href} className="btn btn-primary btn-lg">
                {action.label}
              </a>
              {secondary && (
                <a href={secondary.href} className="btn btn-secondary btn-lg">
                  {secondary.label}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
