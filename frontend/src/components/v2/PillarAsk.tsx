"use client";

import { Chapter } from "./Chapter";
import { StageAsk } from "./StageScenes";
import { ArtAsk } from "./FeatureArt";

/* The stage is live: one piece of the dashboard at work on the chapter gradient (StageScenes); the one wide card is Digibot's chat (FeatureArt), still until hovered. */

export function PillarAsk() {
  return (
    <Chapter
      id="ask"
      eyebrow="Ask anything"
      title="Ask about your account. Get the answer, and the reason."
      body="Ask a question the way you would ask your analyst. For “what happened”, it pulls the figures. For “why”, it investigates: account, then campaign, then ad group, then keyword, until the cause is clear. It tells you what is confirmed and what is still only a possibility."
      stats={[
        ["Any level", "account down to keyword"],
        ["Never estimated", "every answer from your data"],
      ]}
      stageBg="radial-gradient(70% 90% at 95% 0%, rgba(185,207,240,0.95), transparent 65%), radial-gradient(70% 90% at 5% 100%, rgba(228,230,246,0.95), transparent 65%), linear-gradient(135deg,#e9ecf6,#dde5f4)"
      ask="Why did my cost per click go up?"
      stage={<StageAsk />}
      cards={[
        {
          // one wide card: the two former cards ("You see it working", "From what to why") showed one chat twice
          title: "Watch it work, from what to why",
          body: "One conversation moves from “which campaign is most expensive?” to “why?” to “what should I fix first?” Each step shows as it runs, and every answer comes from your account’s figures.",
          ui: <ArtAsk />,
        },
      ]}
      oneLiners={[
        ["Figures as tables and charts", "Right inside the conversation."],
        ["Suggested questions", "To start with, and after every answer."],
        ["Five areas checked", "Measurement, broken ads, budget and bidding, targeting, creative."],
        ["Open any recommendation", "In the conversation, to investigate it further."],
      ]}
    />
  );
}
