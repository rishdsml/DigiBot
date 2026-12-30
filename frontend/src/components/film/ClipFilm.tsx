"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Dashboard } from "../dash-v3/Dashboard";
import { FilmMode, FilmScreen } from "../dash-v3/motion";
import { A_WASTING, Q_WASTING } from "@/components/v2/digibot-qa";
import { SignUp } from "@/components/v2/SignUp";
import { SNIPPETS } from "@/components/film/snippets";

gsap.registerPlugin(useGSAP);

/**
 * Product clips for the landing page, filmed on the real dashboard (dash-v3): /clips?shot=<id>.
 * A 1920×1080 stage, the dashboard in a window, a camera (pan / push in), and a cursor that uses
 * the actual UI. Digibot and its panel sit on a screen layer (they are fixed to the screen in the
 * product too); the cursor sits on a top layer that follows the camera, so it stays in front of both.
 *
 * ?record=1 pauses everything on one clock: the film timeline is seeked frame by frame, and
 * window.__tick(t) advances GSAP and every CSS animation / transition to the same time, so the
 * dashboard's own motion (collapses, counters, tooltips, the spend glow) is exact in every frame.
 * No titles, no annotations, no data changes: only what the dashboard itself shows.
 */
const SW = 1920;
const SH = 1080;
const WIN = 1440;

export type Pt = { x: number; y: number };
export type R = { x: number; y: number; w: number; h: number };
type Target = Pt | (() => Pt);
export type Kit = {
  tl: gsap.core.Timeline;
  win: HTMLElement;
  rect: (el: Element) => R;
  centre: (r: R, fx?: number, fy?: number) => Pt;
  /** a point on any element, measured when the move starts (works for screen-fixed UI too) */
  on: (sel: string | Element, fx?: number, fy?: number) => () => Pt;
  cam: (cy: number, at: number, dur: number, s?: number, cx?: number, free?: boolean) => void;
  moveTo: (p: Target, at: number, dur?: number) => void;
  press: (at: number) => void;
  hoverOn: (el: HTMLElement, at: number, dur: number) => void;
  sweep: (svg: Element, at: number, dur: number, from: number, to: number, fy?: number) => void;
  assistant: (open: boolean, at: number) => void;
  type: (text: string, at: number, cps?: number) => number;
  chat: (detail: Record<string, unknown>, at: number) => void;
  /** zoom the whole picture (page, Digibot, cursor) into a point on screen; no target zooms back out */
  zoom: (at: number, dur: number, z?: number, target?: string | Element, fx?: number, fy?: number) => void;
  /** which nav tab is active (the camera decides the section while filming) */
  nav: (id: string, at: number) => void;
  /** send a film event to the page: dv:film (dashboard state) or dv:film-signup */
  film: (detail: Record<string, unknown>, at: number, name?: string) => void;
  /** the frame, in CSS px */
  size: number[];
};

// Digibot in the film: the brief's sample question about wasted keywords and ads (v2/digibot-qa.ts),
// answered from the mock data; the film then opens those keywords under Zero-conversion spend.
const QUESTION = Q_WASTING;
const ANSWER = A_WASTING;

/** the shared Digibot beat: ask, three thinking steps, the answer (the product's pacing: 650 ms a step) */
function askDigibot(k: Kit, at: number) {
  const { moveTo, on, press, assistant, type, chat } = k;
  moveTo(on(".dv-bot-btn"), at, 1.0);
  press(at + 1.1);
  assistant(true, at + 1.15);
  moveTo(on("#assistant-q", 0.3, 0.5), at + 1.9, 0.8);
  press(at + 2.75);
  const typed = type(QUESTION, at + 2.9);
  moveTo(on("button[aria-label=Send]"), typed + 0.1, 0.5);
  press(typed + 0.7);
  chat({ type: "ask", text: QUESTION }, typed + 0.75);
  [0, 1, 2].forEach((i) => chat({ type: "step", i }, typed + 0.75 + 0.65 * (i + 1)));
  const answered = typed + 0.75 + 0.65 * 4;
  chat({ type: "answer", text: ANSWER }, answered);
  return answered; // when the answer lands
}

const leave = (chart: Element) => () => chart.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: document.body }));

/* ---------- shots ---------- */
export type Shot = {
  s: number;
  full?: boolean;
  /** frame size in CSS px (recorded at 2x); default 1920 by 1080 */
  size?: number[];
  /** screen-fixed UI (Digibot, Settings) sits in a 1440 by 810 viewport at the top of the page, so the camera can move in on it */
  vp?: boolean;
  /** hide the pinned nav (close-ups) */
  nav?: boolean;
  /** what is filmed: the dashboard, or the sign-in */
  page?: "dashboard" | "signup";
  /** runs before the build, on real time: open a panel, expand a row, reach a step */
  prep?: (win: HTMLElement) => void;
  build: (k: Kit) => void;
};
const VPH = 810;

const SHOTS: Record<string, Shot> = {
  // Landing hero (full frame, no background: the screen itself, as a 1440×810 browser viewport).
  // Option A's tour with zoom-ins on each moment: the spend, the trend read day by day, Digibot's
  // answer, the keywords behind the recommendation. Loops.
  "hero-full": {
    s: SW / WIN,
    full: true,
    build: (k) => {
      const { tl, win, rect, centre, on, cam, moveTo, press, hoverOn, sweep, assistant, zoom, nav } = k;
      const spend = win.querySelector<HTMLElement>(".dv-spend")!;
      const chart = win.querySelector<SVGElement>("#trend svg[role=img]")!;
      const row = win.querySelector<HTMLElement>('[data-flip-id="rec-ZERO_CONVERSION_SPEND"]')!;
      const open = row.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
      const top = 0; // clamped to the top of the page: the nav and Account Overview in frame
      const ch = rect(chart);
      const rr = rect(row);
      const home = { x: 1120, y: 560 };

      tl.call(() => open.getAttribute("aria-expanded") === "true" && open.click(), [], 0);
      nav("account-overview", 0);
      cam(top, 0, 0);
      tl.set(".c-cursor", { left: home.x, top: home.y, scale: 1, autoAlpha: 1 }, 0);
      gsap.set(".c-cursor", { left: home.x, top: home.y, scale: 1, autoAlpha: 1 }); // also before the first frame is drawn

      // 1 · the spend, up close
      moveTo(centre(rect(spend), 0.35, 0.6), 0.4, 1.2);
      zoom(0.9, 1.9, 1.5, spend, 0.5, 0.5);
      hoverOn(spend, 1.8, 1.8);
      zoom(3.9, 1.5);

      // 2 · the trend, read day by day, up close
      cam(ch.y + ch.h / 2 - 20, 4.9, 2.1);
      nav("trend", 5.6);
      moveTo({ x: ch.x + ch.w * 0.08, y: ch.y + ch.h * 0.55 }, 5.1, 1.9);
      zoom(7.0, 1.7, 1.38, chart, 0.5, 0.5);
      sweep(chart, 7.2, 3.6, 0.08, 0.92, 0.55);
      zoom(10.6, 1.5);
      tl.call(leave(chart), [], 10.9);

      // 3 · Digibot, asked which keywords or ad are wasting money; in close on its answer
      cam(top, 11.2, 2.1);
      nav("account-overview", 11.8);
      moveTo(home, 11.3, 1.9);
      const answered = askDigibot(k, 13.4);
      zoom(answered - 2.4, 1.7, 1.42, ".dv-panel", 0.5, 0.62);
      // the answer is five lines: held in close 2.4 s longer, so it can be read before the camera moves on
      const after = answered + 2.4;

      // 4 · its "See recommendations": out, down to the row, open it, in close on the keywords
      moveTo(on(".dv-panel .dv-btn-tonal"), after + 0.8, 0.8);
      press(after + 1.8);
      assistant(false, after + 1.85);
      zoom(after + 1.9, 1.5);
      cam(rr.y + 60, after + 2.1, 2.3);
      nav("recommendations", after + 2.9);
      moveTo(centre(rect(open), 0.5, 0.55), after + 2.5, 1.9);
      press(after + 4.6);
      tl.call(() => open.getAttribute("aria-expanded") !== "true" && open.click(), [], after + 4.65);
      cam(rr.y + 330, after + 4.8, 2.0, SW / WIN, WIN / 2, true);
      moveTo({ x: rr.x + rr.w * 0.62, y: rr.y + 430 }, after + 5.1, 1.7);
      zoom(after + 7.0, 1.7, 1.4, "#recommendations table", 0.5, 0.5);
      zoom(after + 9.8, 1.5);
      const end = after + 11.4;
      moveTo(centre(rect(open), 0.5, 0.55), end - 1.4, 0.9);
      press(end - 0.4);
      tl.call(() => open.getAttribute("aria-expanded") === "true" && open.click(), [], end - 0.35);
      cam(top, end - 0.3, 2.6);
      nav("account-overview", end + 1.2);
      moveTo(home, end, 2.0);
      tl.to({}, { duration: 0.1 }, end + 2.3);
    },
  },

  // Option A · Tour: spend → trend read day by day → Digibot asked what to fix → its answer leads to
  // the recommendation, which opens with its evidence → back to the top (loops)
  "hero-a": {
    s: 1.08,
    build: (k) => {
      const { tl, win, rect, centre, on, cam, moveTo, press, hoverOn, sweep, assistant } = k;
      const sec = win.querySelector<HTMLElement>("#account-overview")!;
      const spend = win.querySelector<HTMLElement>(".dv-spend")!;
      const chart = win.querySelector<SVGElement>("#trend svg[role=img]")!;
      const row = win.querySelector<HTMLElement>('[data-flip-id="rec-ZERO_CONVERSION_SPEND"]')!;
      const open = row.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
      const top = rect(sec).y + 440;
      const ch = rect(chart);
      const rr = rect(row);
      const home = { x: WIN - 300, y: top + 260 };

      tl.call(() => open.getAttribute("aria-expanded") === "true" && open.click(), [], 0);
      cam(top, 0, 0);
      tl.set(".c-cursor", { left: home.x, top: home.y, scale: 1, autoAlpha: 1 }, 0);
      gsap.set(".c-cursor", { left: home.x, top: home.y, scale: 1, autoAlpha: 1 }); // also before the first frame is drawn

      moveTo(centre(rect(spend), 0.35, 0.55), 0.5, 1.2);
      hoverOn(spend, 1.6, 1.6);

      cam(ch.y + ch.h / 2 - 30, 3.2, 2.0, 1.16);
      moveTo({ x: ch.x + ch.w * 0.08, y: ch.y + ch.h * 0.55 }, 3.4, 1.8);
      sweep(chart, 5.3, 3.4, 0.08, 0.92, 0.55);
      tl.call(leave(chart), [], 8.9);

      cam(top, 8.9, 2.0);
      moveTo(home, 9.0, 1.8);
      const answered = askDigibot(k, 11.0);

      // the answer's "See recommendations": the panel closes and the camera glides to the row
      moveTo(on(".dv-panel .dv-btn-tonal"), answered + 0.7, 0.8);
      press(answered + 1.7);
      assistant(false, answered + 1.75);
      cam(rr.y + 60, answered + 2.0, 2.2);
      moveTo(centre(rect(open), 0.5, 0.55), answered + 2.4, 1.8);
      press(answered + 4.4);
      tl.call(() => open.getAttribute("aria-expanded") !== "true" && open.click(), [], answered + 4.45);
      cam(rr.y + 400, answered + 4.6, 2.0, 1.08, WIN / 2, true);
      moveTo({ x: rr.x + rr.w * 0.6, y: rr.y + 430 }, answered + 4.9, 1.6);
      const end = answered + 8.2;
      moveTo(centre(rect(open), 0.5, 0.55), end - 1.4, 0.9);
      press(end - 0.4);
      tl.call(() => open.getAttribute("aria-expanded") === "true" && open.click(), [], end - 0.35);
      cam(top, end - 0.3, 2.4);
      moveTo(home, end, 1.8);
      tl.to({}, { duration: 0.1 }, end + 2.1);
    },
  },

  // Option B · Ask first: Digibot opens the clip; its answer leads to the recommendation and its
  // evidence; then the trend, read day by day; back to the top (loops)
  "hero-b": {
    s: 1.08,
    build: (k) => {
      const { tl, win, rect, centre, on, cam, moveTo, press, sweep, assistant } = k;
      const sec = win.querySelector<HTMLElement>("#account-overview")!;
      const chart = win.querySelector<SVGElement>("#trend svg[role=img]")!;
      const row = win.querySelector<HTMLElement>('[data-flip-id="rec-ZERO_CONVERSION_SPEND"]')!;
      const open = row.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
      const top = rect(sec).y + 440;
      const ch = rect(chart);
      const rr = rect(row);
      const home = { x: WIN - 420, y: top + 200 };

      tl.call(() => open.getAttribute("aria-expanded") === "true" && open.click(), [], 0);
      cam(top, 0, 0);
      tl.set(".c-cursor", { left: home.x, top: home.y, scale: 1, autoAlpha: 1 }, 0);
      gsap.set(".c-cursor", { left: home.x, top: home.y, scale: 1, autoAlpha: 1 }); // also before the first frame is drawn

      const answered = askDigibot(k, 0.6);
      moveTo(on(".dv-panel .dv-btn-tonal"), answered + 0.7, 0.8);
      press(answered + 1.7);
      assistant(false, answered + 1.75);
      cam(rr.y + 60, answered + 2.0, 2.2);
      moveTo(centre(rect(open), 0.5, 0.55), answered + 2.4, 1.8);
      press(answered + 4.4);
      tl.call(() => open.getAttribute("aria-expanded") !== "true" && open.click(), [], answered + 4.45);
      cam(rr.y + 400, answered + 4.6, 2.0, 1.08, WIN / 2, true);
      moveTo({ x: rr.x + rr.w * 0.6, y: rr.y + 430 }, answered + 4.9, 1.6);
      let t = answered + 7.6;
      moveTo(centre(rect(open), 0.5, 0.55), t, 0.9);
      press(t + 1.0);
      tl.call(() => open.getAttribute("aria-expanded") === "true" && open.click(), [], t + 1.05);

      t += 1.3;
      cam(ch.y + ch.h / 2 - 30, t, 2.2, 1.16);
      moveTo({ x: ch.x + ch.w * 0.08, y: ch.y + ch.h * 0.55 }, t + 0.3, 1.8);
      sweep(chart, t + 2.3, 3.2, 0.08, 0.92, 0.55);
      tl.call(leave(chart), [], t + 5.7);
      cam(top, t + 5.7, 2.4);
      moveTo(home, t + 6.0, 2.0);
      tl.to({}, { duration: 0.1 }, t + 8.1);
    },
  },

  // Option C · Close-up: the camera stays near the work and travels with the cursor: the spend up
  // close, the chart read up close, then Digibot answering beside it (loops)
  "hero-c": {
    s: 1.45,
    build: (k) => {
      const { tl, win, rect, centre, cam, moveTo, hoverOn, sweep, assistant, chat } = k;
      const spend = win.querySelector<HTMLElement>(".dv-spend")!;
      const chart = win.querySelector<SVGElement>("#trend svg[role=img]")!;
      const sr = rect(spend);
      const ch = rect(chart);
      const start = centre(sr, 0.5, 0.5);
      const rest = { x: sr.x + sr.w * 0.75, y: sr.y + sr.h * 0.85 };

      cam(start.y, 0, 0, 1.45, start.x + 120);
      tl.set(".c-cursor", { left: rest.x, top: rest.y, scale: 1, autoAlpha: 1 }, 0);
      cam(start.y + 40, 0.2, 3.4, 1.38, start.x + 160); // a slow drift while the cursor rests
      moveTo(centre(sr, 0.4, 0.6), 0.4, 1.4);
      hoverOn(spend, 1.6, 1.8);

      // one long glide down to the chart, the cursor travelling with it
      cam(ch.y + ch.h / 2 - 20, 3.6, 2.6, 1.3, ch.x + ch.w / 2);
      moveTo({ x: ch.x + ch.w * 0.08, y: ch.y + ch.h * 0.55 }, 3.8, 2.4);
      sweep(chart, 6.3, 3.6, 0.08, 0.92, 0.55);
      tl.call(leave(chart), [], 10.1);

      // ease back so Digibot's panel sits beside the chart, then ask it
      cam(ch.y + ch.h / 2 + 60, 10.0, 1.8, 1.08, WIN / 2 - 120);
      const answered = askDigibot(k, 11.8);
      assistant(false, answered + 2.6);
      chat({ type: "reset" }, answered + 3.4);
      cam(start.y, answered + 2.8, 2.6, 1.45, start.x + 120);
      moveTo(rest, answered + 3.0, 2.2);
      tl.to({}, { duration: 0.1 }, answered + 5.4);
    },
  },

  // Account Overview: the spend tile, then an AI insight opened and read
  overview: {
    s: 1.25,
    build: ({ tl, win, rect, centre, cam, moveTo, press, hoverOn }) => {
      const sec = win.querySelector<HTMLElement>("#account-overview")!;
      const spend = win.querySelector<HTMLElement>(".dv-spend")!;
      const rows = [...sec.querySelectorAll<HTMLElement>(".dv-row > button")];
      const first = rows[0];
      tl.call(() => rows.forEach((b) => b.getAttribute("aria-expanded") === "true" && b.click()), [], 0);
      const top = rect(sec).y + 420;
      cam(top, 0, 0);
      tl.set(".c-cursor", { left: WIN - 260, top: top + 260, scale: 1, autoAlpha: 1 }, 0);
      moveTo(centre(rect(spend), 0.4, 0.6), 0.4, 0.9);
      hoverOn(spend, 1.2, 1.4);
      const fr = rect(first);
      moveTo(centre(fr, 0.92, 0.3), 2.8, 0.8);
      press(3.7);
      tl.call(() => first.getAttribute("aria-expanded") !== "true" && first.click(), [], 3.75);
      cam(fr.y + 70, 3.8, 1.0, 1.55, fr.x + fr.w / 2);
      moveTo(centre(fr, 0.55, 0.9), 4.2, 1.2);
      press(7.0);
      tl.call(() => first.getAttribute("aria-expanded") === "true" && first.click(), [], 7.05);
      cam(top, 7.2, 1.1);
      moveTo({ x: WIN - 260, y: top + 260 }, 7.5, 1.0);
      tl.to({}, { duration: 0.6 }, 8.5);
    },
  },
};

/** shot and record mode come from the URL (/clips?shot=<id>&record=1), read by the page */
export function ClipFilm({ shot, rec }: { shot: string; rec: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [screen, setScreen] = useState<HTMLElement | null>(null);
  const def0 = shot ? (SNIPPETS[shot] ?? SHOTS[shot]) : undefined;
  const full = Boolean(def0?.full);
  const vp = Boolean(def0?.vp);
  const sw = def0?.size?.[0] ?? SW;
  const sh = def0?.size?.[1] ?? SH;
  const vz = full ? SW / WIN : 1.08; // the viewport's zoom: screen-fixed UI is sized like the page

  useEffect(() => {
    const fit = () => setScale(rec ? 1 : Math.min(innerWidth / sw, innerHeight / sh));
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [rec, sw, sh]);

  useGSAP(
    (_, contextSafe) => {
      if (!shot || !screen) return;
      const def = SNIPPETS[shot] ?? SHOTS[shot];
      if (!def) return;
      const build = contextSafe!(() => {
        const root = stage.current!;
        const q = gsap.utils.selector(root);
        const world = q(".c-world")[0] as HTMLElement;
        const topLayer = q(".c-top")[0] as HTMLElement;
        const win = q(".c-win")[0] as HTMLElement;
        const cursor = q(".c-cursor")[0] as HTMLElement;
        const ripple = q(".c-ripple")[0] as HTMLElement;
        gsap.set(world, { x: 0, y: 0, scale: 1 });
        const wr = world.getBoundingClientRect();
        const k = wr.width / world.offsetWidth;
        const rect = (el: Element): R => {
          const r = el.getBoundingClientRect();
          return { x: (r.left - wr.left) / k, y: (r.top - wr.top) / k, w: r.width / k, h: r.height / k };
        };
        // read the cursor's own style: gsap.getProperty(svg, "left") reports 0 for an SVG element,
        // which made every move (and every click ripple) start from the top-left corner
        const here = (): Pt => ({ x: parseFloat(cursor.style.left) || 0, y: parseFloat(cursor.style.top) || 0 });
        const on = (sel: string | Element, fx = 0.5, fy = 0.5) => () => {
          const el = typeof sel === "string" ? root.querySelector(sel) : sel;
          if (!el) return here();
          const b = el.getBoundingClientRect();
          const w = world.getBoundingClientRect();
          const kk = w.width / world.offsetWidth;
          return { x: (b.left + b.width * fx - w.left) / kk, y: (b.top + b.height * fy - w.top) / kk };
        };
        const DH = win.offsetHeight;
        const S = def.s;
        const tl = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
        const clampY = (cy: number, s: number) => Math.min(Math.max(cy, sh / 2 / s), DH - sh / 2 / s);
        const clampX = (cx: number, s: number) => (WIN * s <= sw ? cx : Math.min(Math.max(cx, sw / 2 / s), WIN - sw / 2 / s));
        const camAt = (cy: number, s: number, cx = WIN / 2, free = false) => ({ x: sw / 2 - clampX(cx, s) * s, y: sh / 2 - (free ? cy : clampY(cy, s)) * s });
        // the camera moves on a long, soft in-out curve so it never starts or stops abruptly
        const cam = (cy: number, at: number, dur: number, s = S, cx = WIN / 2, free = false) => {
          // a cut (no duration) is a set, so one placed at 0 is already there on the first frame
          if (dur === 0) tl.set(world, { ...camAt(cy, s, cx, free), scale: s }, at);
          else tl.to(world, { ...camAt(cy, s, cx, free), scale: s, duration: dur, ease: "sine.inOut" }, at);
        };
        const moveTo = (to: Target, at: number, dur = 0.9) => {
          const p = { k: 0 };
          let a: Pt = { x: 0, y: 0 };
          let b: Pt = { x: 0, y: 0 };
          tl.fromTo(
            p,
            { k: 0 },
            {
              k: 1,
              duration: dur,
              ease: "power2.inOut",
              immediateRender: false,
              onStart: () => {
                a = here();
                b = typeof to === "function" ? to() : to;
              },
              // GSAP renders progress 0 before onStart has measured the start point: skip that frame,
              // or the cursor is drawn at (0, 0) for a frame at the start of every move
              onUpdate: () => {
                if (p.k === 0) return;
                gsap.set(cursor, { left: a.x + (b.x - a.x) * p.k, top: a.y + (b.y - a.y) * p.k });
              },
            },
            at,
          );
        };
        const press = (at: number) => {
          tl.to(cursor, { scale: 0.86, duration: 0.08, ease: "power2.in" }, at);
          tl.to(cursor, { scale: 1, duration: 0.24, ease: "back.out(3)" }, at + 0.08);
          tl.call(() => {
            const p = here();
            gsap.set(ripple, { left: p.x, top: p.y });
          }, [], at);
          tl.fromTo(ripple, { scale: 0.3, autoAlpha: 0.6 }, { scale: 1.6, autoAlpha: 0, duration: 0.55, ease: "power2.out", immediateRender: false }, at);
        };
        const centre = (r: R, fx = 0.5, fy = 0.5) => ({ x: r.x + r.w * fx, y: r.y + r.h * fy });
        const hoverOn = (el: HTMLElement, at: number, dur: number) => {
          tl.to(el, { y: -3, duration: 0.4, ease: "power2.out" }, at);
          tl.to(el, { y: 0, clearProps: "transform", duration: 0.4, ease: "power2.inOut" }, at + dur);
        };
        const sweep = (svg: Element, at: number, dur: number, from: number, to: number, fy = 0.5) => {
          const p = { f: from };
          // the cursor is placed from the chart's live position and the same point is sent to the
          // chart, so the cursor and the chart's own crosshair never drift apart
          const send = () => {
            const b = svg.getBoundingClientRect();
            const w = world.getBoundingClientRect();
            const kk = w.width / world.offsetWidth;
            const cx = b.left + b.width * p.f;
            const cy = b.top + b.height * fy;
            gsap.set(cursor, { left: (cx - w.left) / kk, top: (cy - w.top) / kk });
            svg.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: cx, clientY: cy, pointerType: "mouse" }));
          };
          tl.fromTo(p, { f: from }, { f: to, duration: dur, ease: "sine.inOut", onUpdate: send, immediateRender: false }, at);
        };
        const assistant = (open: boolean, at: number) => {
          tl.call(() => {
            window.dispatchEvent(new CustomEvent("dv:film", { detail: { assistant: open } }));
          }, [], at);
        };
        const chat = (detail: Record<string, unknown>, at: number) => {
          tl.call(() => {
            window.dispatchEvent(new CustomEvent("dv:film-chat", { detail }));
          }, [], at);
        };
        const lens = q(".c-lens")[0] as HTMLElement;
        const zoom = (at: number, dur: number, z = 1, target?: string | Element, fx = 0.5, fy = 0.5) => {
          const p = { k: 0 };
          let a = { x: 0, y: 0, s: 1 };
          let b = { x: 0, y: 0, s: 1 };
          tl.fromTo(
            p,
            { k: 0 },
            {
              k: 1,
              duration: dur,
              ease: "sine.inOut",
              immediateRender: false,
              onStart: () => {
                a = { x: Number(gsap.getProperty(lens, "x")), y: Number(gsap.getProperty(lens, "y")), s: Number(gsap.getProperty(lens, "scale")) };
                const el = typeof target === "string" ? root.querySelector(target) : target;
                if (!el || z === 1) {
                  b = { x: 0, y: 0, s: 1 };
                  return;
                }
                // bring the point towards the centre, but never past the frame's edges
                const r = el.getBoundingClientRect();
                const st = root.getBoundingClientRect();
                const ks = st.width / sw;
                const px = (r.left + r.width * fx - st.left) / ks;
                const py = (r.top + r.height * fy - st.top) / ks;
                b = {
                  x: Math.min(0, Math.max(sw * (1 - z), sw / 2 - px * z)),
                  y: Math.min(0, Math.max(sh * (1 - z), sh / 2 - py * z)),
                  s: z,
                };
              },
              onUpdate: () => {
                if (p.k === 0) return; // same as the cursor: never draw before the start is measured
                gsap.set(lens, { x: a.x + (b.x - a.x) * p.k, y: a.y + (b.y - a.y) * p.k, scale: a.s + (b.s - a.s) * p.k });
              },
            },
            at,
          );
        };
        const nav = (id: string, at: number) => {
          tl.call(() => {
            window.dispatchEvent(new CustomEvent("dv:film", { detail: { active: id } }));
          }, [], at);
        };
        const film = (detail: Record<string, unknown>, at: number, name = "dv:film") => {
          tl.call(() => {
            window.dispatchEvent(new CustomEvent(name, { detail }));
          }, [], at);
        };
        const type = (text: string, at: number, cps = 22) => {
          for (let i = 1; i <= text.length; i++) chat({ type: "type", text: text.slice(0, i) }, at + i / cps);
          return at + text.length / cps;
        };

        tl.set(ripple, { autoAlpha: 0 }, 0);
        tl.set(lens, { x: 0, y: 0, scale: 1 }, 0);
        assistant(false, 0);
        chat({ type: "reset" }, 0);
        def.build({ tl, win, rect, centre, on, cam, moveTo, press, hoverOn, sweep, assistant, type, chat, zoom, nav, film, size: [sw, sh] });
        // the cursor layer follows the camera
        tl.eventCallback("onUpdate", () => {
          topLayer.style.transform = world.style.transform;
        });

        const w = window as unknown as { __tl: gsap.core.Timeline; __tick?: (t: number) => void; __size?: number[] };
        w.__tl = tl;
        w.__size = [sw, sh];
        if (rec) {
          // one clock for everything: GSAP (counters, collapses) and every CSS animation / transition
          const base = gsap.ticker.time;
          gsap.ticker.remove(gsap.updateRoot);
          const seen = new WeakMap<Animation, number>();
          // entrances that already ran before filming (kept by fill: both) stay finished, not rewound
          const done = new WeakSet<Animation>(document.getAnimations().filter((a) => a.playState === "finished"));
          w.__tick = (t: number) => {
            topLayer.style.transform = world.style.transform;
            gsap.updateRoot(base + t);
            document.getAnimations().forEach((a) => {
              if (!(a instanceof CSSAnimation || a instanceof CSSTransition) || done.has(a)) return;
              if (!seen.has(a)) seen.set(a, t);
              a.pause();
              a.currentTime = Math.max(0, t - seen.get(a)!) * 1000;
            });
          };
          tl.seek(0);
        } else tl.repeat(-1).play();
      });
      // a shot can set the page up first (a panel open, a step reached) so it is measured as filmed
      const ids: ReturnType<typeof setTimeout>[] = [];
      if (def.prep) ids.push(setTimeout(() => def.prep!(stage.current!.querySelector<HTMLElement>(".c-win")!), 900));
      // focus inside an opened panel scrolls the clipped film boxes; the camera alone decides what is seen
      const unscroll = () => {
        stage.current?.querySelectorAll<HTMLElement>(".c-lens, .c-world, .c-win, .c-screen").forEach((e) => {
          e.scrollTop = 0;
          e.scrollLeft = 0;
        });
        if (stage.current) stage.current.scrollTop = stage.current.scrollLeft = 0;
      };
      const box = stage.current!;
      box.addEventListener("scroll", unscroll, true);
      ids.push(setTimeout(unscroll, 2300));
      ids.push(setTimeout(build, def.prep ? 2400 : 1600));
      return () => {
        ids.forEach(clearTimeout);
        box.removeEventListener("scroll", unscroll, true);
      };
    },
    { scope: stage, dependencies: [shot, screen, sw, sh] },
  );

  return (
    <div className={`fixed inset-0 grid overflow-hidden bg-[#dfe6f6] ${rec ? "place-items-start" : "place-items-center"}`}>
      {def0?.nav === false && <style>{`.c-nonav [data-dash-header]{display:none}`}</style>}
      {/* close-ups that are not about Digibot leave out its floating button and greeting */}
      {def0?.nav === false && !vp && <style>{`.c-nonav .dv-bot-btn,.c-nonav .dv-hello{display:none}`}</style>}
      <div
        ref={stage}
        className={`relative overflow-hidden ${def0?.nav === false ? "c-nonav" : ""}`}
        style={{ width: sw, height: sh, transform: `scale(${scale})`, transformOrigin: rec ? "0 0" : undefined, flex: "none" }}
      >
        {/* the brand ground: butter light top left, soft blue falling to the lower right, on cool blue-white */}
        {!full && (
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(50% 65% at 6% 0%, rgb(243 229 174 / 0.9) 0%, rgb(243 229 174 / 0) 72%), radial-gradient(70% 90% at 100% 100%, #8fa7e0 0%, rgb(143 167 224 / 0) 70%), radial-gradient(55% 75% at 0% 100%, #c3d2f1 0%, rgb(195 210 241 / 0) 72%), linear-gradient(160deg, #e8edf8 0%, #cdd8f1 100%)",
            }}
          />
        )}
        <div className="c-lens absolute inset-0 origin-top-left">
          <div className="c-world absolute left-0 top-0 origin-top-left" style={{ width: WIN }}>
            <div
              className={`c-win absolute left-0 top-0 overflow-hidden bg-[#fafbfc] ${full ? "" : "rounded-[28px] shadow-[0_0_0_1px_rgb(55_59_139/0.10),0_50px_120px_-40px_rgb(43_46_112/0.55)]"}`}
              style={{ width: WIN }}
            >
              <FilmMode.Provider value={true}>
                <FilmScreen.Provider value={screen}>
                  <div className="pointer-events-none">{def0?.page === "signup" ? <SignUp /> : <Dashboard />}</div>
                </FilmScreen.Provider>
              </FilmMode.Provider>
            </div>
            {/* close-ups: the viewport (Digibot, Settings) is part of the page the camera films; its transform makes it the box fixed UI sits in */}
            {vp && (
              <div
                ref={setScreen}
                className="c-screen dash dv3 pointer-events-none absolute left-0 top-0"
                style={{ width: WIN, height: VPH, transform: "translateZ(0)", background: "transparent", minHeight: 0 }}
              />
            )}
          </div>
          {/* a soft indigo vignette takes the glare off the edges of the white UI */}
          {!full && <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(120% 95% at 50% 42%, rgb(43 46 112 / 0) 58%, rgb(43 46 112 / 0.16) 100%)" }} />}
          {/* screen-fixed UI (nav, Digibot, its panel) renders here, like the viewport in the product */}
          {!vp && (
            <div
              ref={setScreen}
              className="c-screen dash dv3 pointer-events-none absolute left-0 top-0 origin-top-left"
              style={{ width: sw / vz, height: sh / vz, transform: `scale(${vz})`, background: "transparent", minHeight: 0 }}
            />
          )}
          <div className="c-top pointer-events-none absolute left-0 top-0 z-[95] origin-top-left" style={{ width: WIN }}>
            <span className="c-ripple absolute -ml-6 -mt-6 size-12 rounded-full border-2 border-indigo/50" />
            <svg className="c-cursor absolute -ml-[5px] -mt-[3px] size-8 drop-shadow-[0_6px_12px_rgb(35_36_46/0.35)]" viewBox="0 0 24 24">
              <path d="M5 3l14 8-6.5 1.6L9.5 19z" fill="#23242e" stroke="#fdfdfe" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
