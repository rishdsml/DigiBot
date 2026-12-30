/**
 * Digibot in a state screen: the dashboard mascot (same head, ears, cheeks, gold antenna light and
 * chest light as DigibotArt) sitting down, with a speech bubble that says what is going on.
 *  - Something went wrong (worried, scratching its head): "!" failed, crossed-out signal offline,
 *    lock session ended, no-entry denied, clock slow, hourglass busy, "?" page not found.
 *  - Nothing here (curious, scratching its head): "…" empty, magnifier no search results.
 *  - Nothing to do (happy, waving): a check mark.
 * Brand palette only: indigo, steel white, soft blue (the HeroV2 fall), butter gold. No lavender.
 * Always moving, never fading: it sways gently on the spot (its shadow breathing with it), keeps
 * scratching its head (or waving) every few seconds, the antenna light and chest light glow in
 * turn, and the bubble pops up from its tail, then floats. Reduced motion: still.
 */
export type OopsKind =
  | "failed"
  | "offline"
  | "session"
  | "denied"
  | "slow"
  | "busy"
  | "missing"
  | "empty"
  | "search"
  | "clear";

const GLYPH: Record<OopsKind, string> = {
  failed: "M100 13.5v8M100 26.4v.1",
  offline: "M91.5 19.5a12 12 0 0 1 17 0M94.5 22.5a7.5 7.5 0 0 1 11 0M100 26.5v.1M92 13l16 16",
  session: "M95.5 19v-2.5a4.5 4.5 0 0 1 9 0V19M93.5 19h13v9h-13zM100 22.5v2",
  denied: "M93 20a7 7 0 1 0 14 0a7 7 0 1 0-14 0M95.2 15.2l9.6 9.6",
  slow: "M93 20a7 7 0 1 0 14 0a7 7 0 1 0-14 0M100 16v4.2l2.8 1.8",
  busy: "M95 12.5h10M95 27.5h10M96.5 13c0 4.5 7 4.5 7 7s-7 2.5-7 7M103.5 13c0 4.5-7 4.5-7 7s7 2.5 7 7",
  missing: "M96 16.5a4 4 0 1 1 5.6 3.7c-1 .5-1.6 1.2-1.6 2.3v.8M100 27.2v.1",
  empty: "M93.5 20.5v.1M100 20.5v.1M106.5 20.5v.1",
  search: "M92.5 18.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M102.2 22.4l4.6 4.6",
  clear: "M93.5 20.5l4.5 4.5 8.5-9.5",
};

type Mood = "worried" | "curious" | "happy";
const MOOD: Record<OopsKind, Mood> = {
  failed: "worried",
  offline: "worried",
  session: "worried",
  denied: "worried",
  slow: "worried",
  busy: "worried",
  missing: "worried",
  empty: "curious",
  search: "curious",
  clear: "happy",
};

export function DigibotOops({ kind = "failed", className = "" }: { kind?: OopsKind; className?: string }) {
  const mood = MOOD[kind];
  return (
    <svg viewBox="0 0 124 112" aria-hidden="true" className={`bot-oops ${className}`}>
      {/* soft blue backdrop and the floor shadow */}
      <ellipse cx="60" cy="72" rx="46" ry="30" fill="#eef3fb" />
      <ellipse className="bot-oops-shadow" cx="58" cy="104" rx="34" ry="3.5" fill="#2b2e70" opacity="0.1" />

      <g className="bot-oops-bob">
        {/* "oops" dashes, only when something went wrong */}
        {mood === "worried" && (
          <g className="bot-oops-dashes" stroke="#373b8b" strokeWidth="2.6" strokeLinecap="round">
            <path d="M14 30l6 2.2M18 20l5 5M28 14l1 5.5" />
          </g>
        )}

        {/* body, sitting, with Digibot's chest light */}
        <rect x="37" y="64" width="40" height="32" rx="15" fill="#2b2e70" />
        <circle className="bot-oops-heart" cx="57" cy="79" r="3.6" fill="#f3e5ae" />
        {/* feet */}
        <ellipse cx="45" cy="96" rx="9" ry="8" fill="#4a4fa3" />
        <ellipse cx="70" cy="96" rx="9" ry="8" fill="#4a4fa3" />
        {/* left arm, resting */}
        <rect x="28" y="68" width="10" height="22" rx="5" fill="#373b8b" transform="rotate(18 33 70)" />

        {/* head, tilted a little */}
        <g transform={mood === "happy" ? "rotate(4 57 42)" : "rotate(-7 57 42)"}>
          <path d="M57 21v-8" stroke="#2b2e70" strokeWidth="3" strokeLinecap="round" />
          <circle className="bot-oops-light" cx="57" cy="11" r="4.6" fill="#d0ae3e" />
          <rect x="23" y="34" width="6" height="14" rx="3" fill="#2b2e70" />
          <rect x="85" y="34" width="6" height="14" rx="3" fill="#2b2e70" />
          <rect x="27" y="20" width="60" height="45" rx="18" fill="#373b8b" />
          <rect x="33" y="26" width="48" height="32" rx="13" fill="#eef3fb" />
          {mood === "happy" ? (
            /* smiling eyes and a smile */
            <g fill="none" stroke="#2b2e70" strokeWidth="2.6" strokeLinecap="round">
              <path d="M43.5 43.5q3.5-4.5 7 0M62.5 43.5q3.5-4.5 7 0" />
              <path d="M51.5 49.5q5.5 5 11 0" />
            </g>
          ) : (
            <>
              {mood === "worried" ? (
                <path d="M43 35.5q4-2.6 8 .2" fill="none" stroke="#2b2e70" strokeWidth="2" strokeLinecap="round" />
              ) : (
                /* curious: one brow up */
                <path d="M62 33.5q4-2 8 .5" fill="none" stroke="#2b2e70" strokeWidth="2" strokeLinecap="round" />
              )}
              <ellipse cx="47" cy="42" rx="3" ry="3.8" fill="#2b2e70" />
              <ellipse cx="66" cy="42" rx="3" ry="3.8" fill="#2b2e70" />
              {mood === "worried" ? (
                <ellipse cx="57" cy="51" rx="2.2" ry="2.6" fill="#2b2e70" />
              ) : (
                <path d="M53.5 51.5q3.5 1.5 7-.5" fill="none" stroke="#2b2e70" strokeWidth="2.2" strokeLinecap="round" />
              )}
            </>
          )}
          <circle cx="40" cy="49" r="2.2" fill="#f3e5ae" />
          <circle cx="74" cy="49" r="2.2" fill="#f3e5ae" />
        </g>

        {/* right arm: scratching its head, or waving when all is well */}
        {mood === "happy" ? (
          <g className="bot-oops-wave">
            <path d="M75 72c8-3 12-10 13-20" fill="none" stroke="#373b8b" strokeWidth="10" strokeLinecap="round" />
            <circle cx="88.5" cy="49" r="6.8" fill="#373b8b" />
          </g>
        ) : (
          <g className="bot-oops-arm">
            <path d="M72 72c9-2 13-10 11-22" fill="none" stroke="#373b8b" strokeWidth="10" strokeLinecap="round" />
            <circle cx="82.5" cy="47" r="6.8" fill="#373b8b" />
          </g>
        )}
      </g>

      {/* speech bubble: pops up once, then floats */}
      <g className="bot-oops-bubble">
        <g className="bot-oops-float">
          <path d="M100 4c10.5 0 18 7 18 16s-7.5 16-18 16c-2.6 0-5-.4-7.2-1.2L86 38.5l1.8-7.2C84.2 28.4 82 24.4 82 20c0-9 7.5-16 18-16z" fill={mood === "happy" ? "#f3e5ae" : "#d6e3f6"} />
          <path d={GLYPH[kind]} fill="none" stroke="#2b2e70" strokeWidth={kind === "empty" ? 3.6 : 2.8} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
