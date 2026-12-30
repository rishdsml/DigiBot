"use client";

import { scrollToHash } from "@/components/Nav";
import { GRAIN_FINE } from "./Chapter";
import { TileAsk, TileBrief, TileRecs, TileView } from "./StageScenes";

/**
 * New landing · 4. Overview (SITE-COPY.md §4), on Amplemarket's "All-in-one platform" block.
 * The four cards index the page: the three Tier 1 showcases plus the morning brief. Each tile
 * shows a live piece of the real dashboard (StageScenes tiles): at rest a still, framed mini screen
 * on a grainy palette gradient, centred and dissolving at its foot; on hover it plays (a cursor uses the
 * dashboard's own buttons and the camera follows it). The cards share the grid's rows (subgrid), so
 * tiles, titles and descriptions line up across the row even when a title runs to two lines. No entrance
 * slide: it fought the hover transition and left the cards stuck at different heights. (The filmed /media/snippets tiles had a dark
 * opening and a glitching loop; they are no longer used.)
 */
const CARDS = [
  {
    href: "#pillar-see",
    Tile: TileView,
    name: "Unified intelligence",
    body: "Every platform in one view. Where the money went, and what came back.",
    bg: "radial-gradient(80% 90% at 0% 0%, #cfe1f7, transparent 70%), radial-gradient(80% 90% at 100% 100%, #d3e8de, transparent 70%), #e6eef8",
  },
  {
    href: "#pillar-act",
    Tile: TileRecs,
    name: "Intelligence dashboard",
    body: "Performance in rupees, and a ranked list of what to do about it.",
    bg: "radial-gradient(80% 90% at 0% 100%, #f3e5ae, transparent 70%), radial-gradient(80% 90% at 100% 0%, #e9dcb3, transparent 70%), #f2eee2",
  },
  {
    href: "#pillar-ask",
    Tile: TileAsk,
    name: "AI agent",
    body: "Ask what happened or why. Get the answer with the evidence behind it.",
    bg: "radial-gradient(80% 90% at 100% 100%, #b9cff0, transparent 70%), radial-gradient(80% 90% at 0% 0%, #e4e6f6, transparent 70%), #e9ecf6",
  },
  {
    href: "#morning-brief",
    Tile: TileBrief,
    name: "Morning brief",
    body: "What needs your attention today, on WhatsApp before you start work.",
    bg: "radial-gradient(80% 90% at 100% 0%, #d3e8de, transparent 70%), radial-gradient(80% 90% at 0% 100%, #d9e5f6, transparent 70%), #eaf1ef",
  },
];

export function Pillars() {
  return (
    <section aria-labelledby="pillars-title" className="border-t border-line bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <header className="mx-auto max-w-[720px] text-center">
          <h2 id="pillars-title" className="text-balance text-[clamp(30px,3.2vw,44px)] leading-[1.1] tracking-[-0.03em]">
            One place that watches every rupee you spend on ads
          </h2>
          <p className="mx-auto mt-6 max-w-[700px] text-balance text-lede text-ink-muted">
            It connects your ad accounts, learns how your business normally performs, and brings you the few things that need a decision.
            You spend smarter, waste less, and see better returns on the same budget.
          </p>
        </header>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((c) => {
            return (
              <a
                key={c.name}
                href={c.href}
                onClick={scrollToHash}
                data-pillar
                className="group row-span-3 grid grid-rows-subgrid gap-y-0 rounded-[20px] bg-surface/70 p-2 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-32px_rgb(43_46_112/0.45)]"
              >
                <div aria-hidden="true" className="relative aspect-[236/180] overflow-hidden rounded-[14px]" style={{ background: c.bg }}>
                  {/* the grain the big stages wear */}
                  <span className="pointer-events-none absolute inset-0 opacity-[0.9] mix-blend-soft-light" style={{ backgroundImage: GRAIN_FINE, backgroundSize: "200px 200px" }} />
                  <span className="pointer-events-none absolute inset-0 opacity-[0.32]" style={{ backgroundImage: GRAIN_FINE, backgroundSize: "200px 200px" }} />
                  {/* a mini screen: centred, equal margins at the sides and top, dissolving at its foot */}
                  <div className="absolute inset-x-[8%] bottom-0 top-[9%]">
                    <c.Tile />
                  </div>
                </div>
                <h3 className="px-3 pt-5 text-[18px] font-medium leading-[1.3] tracking-[-0.01em]">
                  {c.name.split(" ").slice(0, -1).join(" ")}{" "}
                  {/* the last word and the arrow never part, so the arrow never sits on a line of its own */}
                  <span className="whitespace-nowrap">
                    {c.name.split(" ").at(-1)}
                    <svg viewBox="0 0 16 16" className="ml-1 inline-block size-3.5 -translate-y-px align-middle text-ink-muted transition-transform duration-300 group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                      <path d="m6 4 4 4-4 4" />
                    </svg>
                  </span>
                </h3>
                <p className="px-3 pb-3 pt-2 text-small text-ink-muted">{c.body}</p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
