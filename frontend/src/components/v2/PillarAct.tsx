"use client";

import { Chapter } from "./Chapter";
import { StageAct } from "./StageScenes";
import { ArtBrief, ArtWaste } from "./FeatureArt";

/* The stage is live: one piece of the dashboard at work on the chapter gradient (StageScenes); the two cards are small drawn fragments (FeatureArt), still until hovered. */

export function PillarAct() {
  return (
    <Chapter
      id="act"
      eyebrow="Intelligence dashboard"
      title="Not just where your money went. Where it should go next."
      body="One screen answers two questions: how is my advertising doing, and what should I do about it? Performance leads with rupees. Below it, a short ranked list says what is happening, shows the data that proves it, and gives one practical next step."
      stats={[
        ["4 priority levels", "ordered by business impact"],
        ["Evidence", "behind every recommendation"],
      ]}
      stageBg="radial-gradient(70% 90% at 5% 0%, rgba(243,229,174,0.95), transparent 65%), radial-gradient(70% 90% at 95% 100%, rgba(233,220,179,0.9), transparent 65%), linear-gradient(135deg,#f4efe1,#eee6cf)"
      ask="What should I fix first?"
      stage={<StageAct />}
      cards={[
        {
          id: "morning-brief",
          title: "Your morning brief, on WhatsApp",
          body: "Every morning, the few things that need a decision arrive as a short message, before you start work.",
          ui: <ArtBrief />,
        },
        {
          id: "wasted-spend",
          title: "Spend that isn't paying back",
          body: "It finds inefficient spend at campaign, ad group and keyword level, with the money involved, a likely cause and one next step.",
          ui: <ArtWaste />,
        },
      ]}
      oneLiners={[
        ["Clicks getting expensive", "Cost per click rising faster than usual."],
        ["Results getting expensive", "Each conversion costing more."],
        ["Spend without results", "Money going out with nothing coming back."],
        ["Lost visibility", "Ads showing less because the budget ran out or competitors ranked higher."],
      ]}
    />
  );
}
