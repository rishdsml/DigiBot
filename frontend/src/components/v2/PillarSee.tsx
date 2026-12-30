"use client";

import { Chapter } from "./Chapter";
import { StageSee } from "./StageScenes";
import { ArtMoney, ArtVerdict } from "./FeatureArt";

/* The stage is live: one piece of the dashboard at work on the chapter gradient (StageScenes); the two cards are small drawn fragments (FeatureArt), still until hovered. */

export function PillarSee() {
  return (
    <Chapter
      id="see"
      eyebrow="Unified intelligence"
      title="All your advertising, in one view"
      body="Connect your Google, Meta and ChatGPT ad accounts once. Your spend, results and costs come together in one place, in the same terms, whichever platform they came from. No spreadsheets, no exports, no switching between dashboards."
      stats={[
        ["3 platforms", "in one view"],
        ["Every day", "data refreshed, time shown"],
      ]}
      stageBg="radial-gradient(70% 90% at 10% 0%, rgba(211,232,222,0.95), transparent 65%), radial-gradient(70% 90% at 95% 100%, rgba(150,180,232,0.95), transparent 65%), linear-gradient(135deg,#e8f0f6,#dbe6f5)"
      ask="Where is my advertising money going?"
      stage={<StageSee />}
      cards={[
        {
          title: "The money first",
          body: "Spend, conversions and cost per conversion lead every view, in rupees, before any percentage.",
          ui: <ArtMoney />,
        },
        {
          title: "Good or bad, not just up or down",
          body: "Rising conversions show as better, and a rising cost per conversion shows as worse.",
          ui: <ArtVerdict />,
        },
      ]}
      oneLiners={[
        ["Campaign breakdown", "See which campaigns use the most money and which return the most."],
        ["Day-by-day trends", "Spot the day something changed."],
        ["Down to the keyword", "Open any campaign into its ad groups and keywords."],
        ["Side-by-side platforms", "See which platform gives the best return for the money."],
      ]}
    />
  );
}
