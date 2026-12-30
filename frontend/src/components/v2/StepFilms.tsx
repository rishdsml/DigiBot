"use client";

import { Snippet } from "./Snippet";
import { LearnsContext } from "./LearnsContext";

/** How it works: each step is a film of the real product (the sign-in, then the dashboard); step 02 is Digibot building context, drawn live (LearnsContext). */
function Frame({ id, tall }: { id: string; tall?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[18px] bg-surface shadow-[0_0_0_1px_rgb(35_36_46/0.06)] ${tall ? "aspect-[496/340]" : "aspect-[496/232]"}`}>
      <Snippet id={id} />
    </div>
  );
}

export const ConnectFilm = () => <Frame id="s-connect" />;
export const LearnsFilm = () => <LearnsContext />;
export const DailyFilm = () => <Frame id="s-daily" />;
export const DecideFilm = () => <Frame id="s-decide" />;
