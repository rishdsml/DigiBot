import gsap from "gsap";
import type { Kit, Pt, R, Shot } from "./ClipFilm";
import { A_BLEEDING, A_WASTING, Q_BLEEDING, Q_WASTING } from "@/components/v2/digibot-qa";

/**
 * Landing snippets: short loops of the real dashboard, one per landing slot (/clips?shot=<id>).
 * Frame sizes are each slot's film area in CSS px at 1440 (the recorder shoots them at 2x):
 *   tile 236x180 (overview tiles) · card 504x288 (section cards) · stage 880x495 (section stages)
 *   step 496x232 / tall 496x340 (How it works)
 * Every clip ends where it began, so it loops without a cut. Google Ads only; the brother's data only.
 * Digibot's answers are the dashboard's own findings, word for word (the live Digibot isn't connected yet).
 */
const TILE = [236, 180];
const CARD = [504, 288];
const STAGE = [880, 495];
const STEP = [496, 232];
const TALL = [496, 340];

// Digibot's questions: the brief's two samples, answered from the mock data (v2/digibot-qa.ts)
const Q_FIX = Q_WASTING;
const A_FIX = A_WASTING;
const Q_COST = Q_BLEEDING;
const A_COST = A_BLEEDING;

const one = <T extends HTMLElement = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;
const byText = (root: ParentNode, sel: string, text: string) =>
  [...root.querySelectorAll<HTMLElement>(sel)].find((e) => e.textContent?.trim() === text) ?? null;
const expanded = (b: Element | null) => b?.getAttribute("aria-expanded") === "true";
const recRow = (win: ParentNode, cat: string) => one(win, `[data-flip-id="rec-${cat}"]`);
const recBtn = (win: ParentNode, cat: string) => one<HTMLButtonElement>(recRow(win, cat), "button[aria-expanded]");
const settingsPanel = () => one(document, ".c-screen .dv-modal-panel");
const botPanel = () => one(document, ".c-screen [role=log]").parentElement!;

/** put the cursor somewhere before the first frame */
function cursorAt(k: Kit, p: Pt) {
  k.tl.set(".c-cursor", { left: p.x, top: p.y, scale: 1, autoAlpha: 1 }, 0);
  gsap.set(".c-cursor", { left: p.x, top: p.y, scale: 1, autoAlpha: 1 });
}
/** a quiet last beat so the loop seam is calm */
const hold = (k: Kit, at: number) => k.tl.to({}, { duration: 0.1 }, at);
/** a click on a real control, on the film's clock */
const click = (k: Kit, el: () => HTMLElement | null, at: number) => k.tl.call(() => el()?.click(), [], at);
/** frame a box: its point (fx, fy) at the frame's centre; the zoom is eased off so the box's full width fits, unless it may overflow (a drift across it) */
const look = (k: Kit, r: R, at: number, dur: number, s: number, fx = 0.5, fy = 0.5, overflow = false) => {
  const z = overflow ? s : Math.min(s, k.size[0] / (r.w + 40));
  k.cam(r.y + r.h * fy, at, dur, z, r.x + r.w * fx, true);
};

/** Digibot (already open): type, send, its three steps at the product's 650 ms, the answer */
function ask(k: Kit, at: number, q: string, a: string) {
  const { moveTo, on, press, type, chat } = k;
  moveTo(on("#assistant-q", 0.3, 0.5), at, 0.7);
  press(at + 0.75);
  const typed = type(q, at + 0.9);
  moveTo(on("button[aria-label=Send]"), typed + 0.1, 0.45);
  press(typed + 0.6);
  chat({ type: "ask", text: q }, typed + 0.65);
  [0, 1, 2].forEach((i) => chat({ type: "step", i }, typed + 0.65 + 0.65 * (i + 1)));
  const answered = typed + 0.65 + 0.65 * 4;
  chat({ type: "answer", text: a }, answered);
  return answered;
}
const openBot = () => window.dispatchEvent(new CustomEvent("dv:film", { detail: { assistant: true } }));
const openSettings = () => window.dispatchEvent(new CustomEvent("dv:film", { detail: { settings: true } }));

/** a Digibot conversation filmed from close by; the panel is open before the first frame */
function botShot(size: number[], s: number, qa: [string, string][], fy = 0.55): Shot {
  return {
    s,
    size,
    vp: true,
    nav: false,
    prep: openBot,
    build: (k) => {
      // the film closes Digibot at 0; open it again in the same instant, so it is open from the first frame
      k.assistant(true, 0);
      const panel = k.rect(botPanel());
      look(k, panel, 0, 0, s, 0.5, fy);
      const home = k.centre(panel, 0.78, 0.9);
      cursorAt(k, home);
      let t = 0.4;
      qa.forEach(([q, a], i) => (t = ask(k, t, q, a) + (i === qa.length - 1 ? 4.2 : 2.2)));
      k.chat({ type: "reset" }, t + 0.2);
      k.moveTo(home, t - 1.4, 1.0);
      hold(k, t + 0.5);
    },
  };
}

/** Profile & Settings, open on the morning brief: the delivery time is changed and changed back */
function briefShot(size: number[], s: number): Shot {
  return {
    s,
    size,
    vp: true,
    nav: false,
    prep: openSettings,
    build: (k) => {
      const { rect, centre, moveTo, press } = k;
      const panel = settingsPanel();
      const head = byText(panel, "h3", "Morning brief")!;
      const block = head.parentElement!;
      const trig = one(block, ".dv-select");
      // the WhatsApp card: the smallest box round the time control that also holds the card's title
      let card: HTMLElement = trig;
      while (card.parentElement && card !== block && !/Daily brief on WhatsApp/.test(card.textContent ?? "")) card = card.parentElement;
      const tr = rect(trig);
      const br = rect(card);
      look(k, br, 0, 0, s, 0.5, 0.36);
      const home = centre(tr, 0.7, 2.6);
      cursorAt(k, home);
      const opts = () => [...block.querySelectorAll<HTMLElement>("[role=option]")];
      const sel = () => opts().findIndex((o) => o.getAttribute("aria-selected") === "true");
      let first = -1;
      k.tl.call(() => (first = sel()), [], 0);
      const pick = (i: () => number, at: number) => {
        moveTo(centre(tr, 0.5, 0.5), at, 0.9);
        press(at + 1.0);
        click(k, () => trig, at + 1.05);
        moveTo(() => {
          const o = opts()[i()];
          return o ? centre(rect(o), 0.4, 0.5) : centre(tr);
        }, at + 1.5, 0.7);
        press(at + 2.4);
        click(k, () => opts()[i()] ?? null, at + 2.45);
      };
      pick(() => Math.min(opts().length - 1, Math.max(0, first) + 2), 0.4);
      // the day buttons: one off and on again
      const day = () => block.querySelectorAll<HTMLElement>(".dv-day")[2] ?? null;
      moveTo(() => (day() ? centre(rect(day()!)) : home), 3.4, 0.9);
      press(4.4);
      click(k, day, 4.45);
      press(5.3);
      click(k, day, 5.35);
      pick(() => Math.max(0, first), 6.0);
      moveTo(home, 8.6, 1.0);
      hold(k, 9.8);
    },
  };
}

export const SNIPPETS: Record<string, Shot> = {
  /* ---------------- overview tiles ---------------- */

  // One view: Account Overview's total spend, the camera drifting across it
  "s-tile-view": {
    s: 0.56,
    size: TILE,
    nav: false,
    build: (k) => {
      const { win, rect, centre, moveTo, hoverOn } = k;
      const spend = one(win, ".dv-spend");
      const sr = rect(spend);
      // the whole card, so the figure is never cut; a slow push in and back out
      look(k, sr, 0, 0, 1, 0.5, 0.5);
      cursorAt(k, centre(sr, 0.5, 0.82));
      look(k, { ...sr, x: sr.x + 40, w: sr.w - 80 }, 0.3, 2.6, 1, 0.5, 0.55);
      moveTo(centre(sr, 0.3, 0.5), 0.6, 1.2);
      hoverOn(spend, 1.8, 1.4);
      look(k, sr, 3.4, 2.4, 1, 0.5, 0.5);
      moveTo(centre(sr, 0.5, 0.82), 3.6, 1.4);
      hold(k, 5.9);
    },
  },

  // Recommendations: the cursor reads down the ranked list
  "s-tile-recs": {
    s: 0.5,
    size: TILE,
    nav: false,
    build: (k) => {
      const { win, rect, centre, moveTo, hoverOn } = k;
      const rows = ["SPEND_EFFICIENCY", "SCALE_BEST_AD", "ZERO_CONVERSION_SPEND"].map((c) => recRow(win, c));
      const r0 = rect(rows[0]);
      const r2 = rect(rows[2]);
      look(k, { x: r0.x, y: r0.y, w: r0.w, h: r2.y + r2.h - r0.y }, 0, 0, 0.5, 0.2, 0.5, true);
      cursorAt(k, centre(r0, 0.12, 0.5));
      rows.forEach((row, i) => {
        moveTo(centre(rect(row), 0.12, 0.5), 0.4 + i * 1.6, 0.9);
        hoverOn(row, 0.9 + i * 1.6, 1.0);
      });
      moveTo(centre(r0, 0.12, 0.5), 5.0, 1.0);
      hold(k, 6.2);
    },
  },

  // Ask: Digibot asked what to fix first
  "s-tile-ask": botShot(TILE, 0.42, [[Q_FIX, A_FIX]]),

  // Morning brief: its settings
  "s-tile-brief": briefShot(TILE, 0.6),

  /* ---------------- See everything ---------------- */

  // Stage: Account Overview, then the trend, narrowed to one campaign and back
  "s-see-stage": {
    s: 0.6,
    size: STAGE,
    nav: false,
    build: (k) => {
      const { win, rect, centre, moveTo, press } = k;
      const ov = rect(one(win, "#account-overview"));
      const trend = one(win, "#trend");
      const tr = rect(trend);
      look(k, ov, 0, 0, 0.6, 0.5, 0.4);
      const home = { x: ov.x + ov.w * 0.7, y: ov.y + ov.h * 0.5 };
      cursorAt(k, home);
      look(k, tr, 1.2, 2.4, 0.6, 0.5, 0.45);
      const trig = [...trend.querySelectorAll<HTMLElement>(".dv-select")].pop()!;
      const opt = (name: string) => () => [...trend.querySelectorAll<HTMLElement>("[role=option]")].find((o) => o.textContent?.trim() === name) ?? null;
      const pick = (name: string, at: number) => {
        moveTo(centre(rect(trig)), at, 1.2);
        press(at + 1.3);
        click(k, () => trig, at + 1.35);
        moveTo(() => (opt(name)() ? centre(rect(opt(name)()!), 0.35, 0.5) : centre(rect(trig))), at + 1.8, 0.6);
        press(at + 2.6);
        click(k, opt(name), at + 2.65);
      };
      pick("Diwali Sale Campaign", 2.2);
      moveTo({ x: tr.x + tr.w * 0.6, y: tr.y + tr.h * 0.6 }, 5.2, 1.0);
      pick("All Campaigns", 7.0);
      look(k, ov, 10.0, 2.4, 0.6, 0.5, 0.4);
      moveTo(home, 10.2, 2.0);
      hold(k, 12.5);
    },
  },

  // The money first: total spend, then the three figures under it
  "s-money": {
    s: 0.9,
    size: CARD,
    nav: false,
    build: (k) => {
      const { win, rect, centre, moveTo, hoverOn } = k;
      const spend = one(win, ".dv-spend");
      const sr = rect(spend);
      const tiles = [...win.querySelectorAll<HTMLElement>("#account-overview dl.dv-surface")].slice(0, 3);
      look(k, sr, 0, 0, 0.9, 0.5, 0.5);
      const home = centre(sr, 0.8, 0.82);
      cursorAt(k, home);
      moveTo(centre(sr, 0.35, 0.6), 0.5, 1.1);
      hoverOn(spend, 1.6, 1.4);
      let t = 3.2;
      if (tiles.length) {
        const a = rect(tiles[0]);
        const b = rect(tiles[tiles.length - 1]);
        look(k, { x: a.x, y: a.y, w: b.x + b.w - a.x, h: a.h }, t, 2.0, 0.9);
        tiles.forEach((el, i) => {
          moveTo(centre(rect(el), 0.4, 0.55), t + 0.5 + i * 1.1, 0.8);
          hoverOn(el, t + 1.1 + i * 1.1, 0.7);
        });
        t += 0.5 + tiles.length * 1.1 + 0.5;
      }
      look(k, sr, t, 2.2, 0.9, 0.5, 0.5);
      moveTo(home, t + 0.2, 1.8);
      hold(k, t + 2.4);
    },
  },

  // Good or bad: AI Insights, what's working and what needs attention, each opened and read
  "s-verdict": {
    s: 0.8,
    size: CARD,
    nav: false,
    build: (k) => {
      const { win, rect, centre, moveTo, press } = k;
      const rows = [...win.querySelectorAll<HTMLElement>("#account-overview .dv-row > button")];
      const good = rows[0];
      const bad = rows.find((b) => /Underperforming/.test(b.textContent ?? "")) ?? rows[2];
      const g = rect(good);
      const b = rect(bad);
      look(k, g, 0, 0, 0.8, 0.5, 1.4);
      const home = centre(g, 0.88, 1.8);
      cursorAt(k, home);
      moveTo(centre(g, 0.94, 0.5), 0.4, 0.9);
      press(1.4);
      click(k, () => good, 1.45);
      look(k, g, 1.5, 1.4, 0.8, 0.5, 2.2);
      press(4.2);
      click(k, () => good, 4.25);
      look(k, b, 4.4, 1.8, 0.8, 0.5, 0.9);
      moveTo(centre(b, 0.94, 0.5), 4.6, 1.4);
      press(6.2);
      click(k, () => bad, 6.25);
      look(k, b, 6.3, 1.4, 0.8, 0.5, 2.2);
      press(9.0);
      click(k, () => bad, 9.05);
      look(k, g, 9.2, 2.0, 0.8, 0.5, 1.4);
      moveTo(home, 9.4, 1.6);
      hold(k, 11.4);
    },
  },

  /* ---------------- Intelligence dashboard ---------------- */

  // Stage: the ranked recommendations; Spend efficiency opens on its evidence and closes
  "s-act-stage": {
    s: 0.62,
    size: STAGE,
    nav: false,
    build: (k) => {
      const { win, rect, centre, moveTo, press, hoverOn } = k;
      const rows = ["SPEND_EFFICIENCY", "SCALE_BEST_AD", "ZERO_CONVERSION_SPEND"].map((c) => recRow(win, c));
      const btn = recBtn(win, "SPEND_EFFICIENCY");
      const sec = rect(one(win, "#recommendations"));
      const r0 = rect(rows[0]);
      // the camera is held inside the page (clamped), so it never shows past the page's end
      const closed = sec.y + sec.h / 2;
      k.cam(closed, 0, 0, 0.62);
      const home = centre(r0, 0.5, 2.2);
      cursorAt(k, home);
      rows.forEach((row, i) => {
        moveTo(centre(rect(row), 0.25, 0.5), 0.4 + i * 1.0, 0.8);
        hoverOn(row, 0.9 + i * 1.0, 0.6);
      });
      moveTo(centre(rect(btn)), 3.4, 1.0);
      press(4.6);
      click(k, () => btn, 4.65);
      k.cam(r0.y + 420, 4.8, 2.0, 0.62);
      moveTo({ x: r0.x + r0.w * 0.45, y: r0.y + 520 }, 5.0, 1.4);
      moveTo(centre(rect(btn)), 8.4, 1.4);
      k.cam(closed, 9.0, 1.4, 0.62);
      press(10.0);
      click(k, () => btn, 10.05);
      moveTo(home, 10.4, 1.6);
      hold(k, 12.2);
    },
  },

  // Morning brief (shown as the dashboard has it: Profile & Settings)
  "s-brief": briefShot(CARD, 1.0),

  // Spend that isn't paying back: zero-conversion spend, opened on its keywords
  "s-avoidable": {
    s: 0.8,
    size: CARD,
    nav: false,
    prep: (win) => {
      const b = recBtn(win, "ZERO_CONVERSION_SPEND");
      if (!expanded(b)) b.click();
    },
    build: (k) => {
      const { win, rect, centre, moveTo, hoverOn } = k;
      // the detail opens in the panel beside the ranked list
      const table = one(win, "#recommendations table");
      const full = rect(table);
      // the table is wider than the card: keep its left edge (keyword, match, clicks) in frame
      const tr = { ...full, x: full.x - 12, w: CARD[0] / 0.8 };
      const lines = [...table.querySelectorAll<HTMLElement>("tbody tr")].slice(0, 4);
      look(k, tr, 0, 0, 0.8, 0.5, 0.0, true);
      const home = centre(tr, 0.86, 0.2);
      cursorAt(k, home);
      lines.forEach((l, i) => {
        moveTo(centre(rect(l), 0.22, 0.5), 0.4 + i * 1.3, 0.9);
        hoverOn(l, 1.0 + i * 1.3, 0.8);
      });
      const t = 0.4 + lines.length * 1.3;
      look(k, tr, 1.0, t - 0.6, 0.8, 0.5, 0.35, true);
      look(k, tr, t + 0.4, 2.0, 0.8, 0.5, 0.0, true);
      moveTo(home, t + 0.4, 1.8);
      hold(k, t + 2.6);
    },
  },

  /* ---------------- Ask anything ---------------- */

  // Stage: Digibot over the dashboard: opened, asked, thinking, answering, closed
  "s-ask-stage": {
    s: 0.61,
    size: STAGE,
    vp: true,
    nav: false,
    build: (k) => {
      const { moveTo, press, assistant, chat, cam } = k;
      cam(405, 0, 0, 0.61, 720, true);
      const home = { x: 980, y: 560 };
      cursorAt(k, home);
      moveTo(k.on(".dv-bot-btn"), 0.5, 1.0);
      press(1.6);
      assistant(true, 1.65);
      const answered = ask(k, 2.4, Q_FIX, A_FIX);
      moveTo(home, answered + 2.4, 1.2);
      assistant(false, answered + 3.0);
      chat({ type: "reset" }, answered + 3.6);
      hold(k, answered + 4.0);
    },
  },

  // You see it working: the thinking steps, close
  "s-steps": botShot(CARD, 0.88, [[Q_FIX, A_FIX]], 0.62),

  // From what to why: two questions in one conversation
  "s-why": botShot(
    CARD,
    0.8,
    [
      [Q_COST, A_COST],
      [Q_FIX, A_FIX],
    ],
    0.6,
  ),

  /* ---------------- How it works ---------------- */

  // 01 Connect: the sign-in, Continue with Google
  "s-connect": {
    s: 0.6,
    size: STEP,
    page: "signup",
    build: (k) => {
      const { win, rect, centre, moveTo, press, film } = k;
      const ev = (d: Record<string, unknown>, at: number) => film(d, at, "dv:film-signup");
      const panel = one(win, ".onb-panel");
      // the film shows a stand-in address, not the product's own placeholder
      const mail = panel.querySelector<HTMLInputElement>("input[type=email]");
      if (mail) mail.placeholder = "johndoe@gmail.com";
      const g = byText(panel, "button", "Continue with Google")!;
      const pr = rect(panel);
      // the current sign-in (29 Dec) is taller: framed a little higher, so the heading, Google and email all show
      look(k, pr, 0, 0, 0.6, 0.5, 0.43);
      const home = centre(pr, 0.82, 0.78);
      cursorAt(k, home);
      moveTo(centre(rect(g), 0.5, 0.5), 0.5, 1.2);
      press(2.0);
      ev({ type: "busy", which: "google" }, 2.05);
      ev({ type: "busy", which: null }, 5.0);
      moveTo(home, 5.0, 1.2);
      hold(k, 6.4);
    },
  },

  // 02 It learns: the account is linked, its campaigns and ads found
  "s-learns": {
    s: 0.66,
    size: TALL,
    page: "signup",
    prep: () =>
      window.dispatchEvent(
        new CustomEvent("dv:film-signup", {
          detail: { type: "done", data: { email: "you@example.com", customer_id: "000-000-0001", total_campaigns: 25, total_ads: 120, connected: true, token: "mock-token" } },
        }),
      ),
    build: (k) => {
      const { win, rect, centre, moveTo } = k;
      const panel = one(win, ".onb-panel");
      const pr = rect(panel);
      look(k, pr, 0, 0, 0.66, 0.5, 0.5);
      const home = centre(pr, 0.85, 1.02);
      cursorAt(k, home);
      const cta = byText(panel, "a", "Go to dashboard");
      moveTo(cta ? centre(rect(cta)) : home, 1.4, 1.4);
      moveTo(home, 4.2, 1.4);
      hold(k, 6.0);
    },
  },

  // 03 It watches every day: the daily trend, switched to conversions, read day by day, back to cost
  "s-daily": {
    s: 0.6,
    size: STEP,
    nav: false,
    build: (k) => {
      const { win, rect, centre, moveTo, press, sweep } = k;
      const trend = one(win, "#trend");
      const chart = one(trend, "svg[role=img]");
      const ch = rect(chart);
      const tr = rect(trend);
      const btn = (name: string) => byText(trend, "button", name)!;
      const top = rect(btn("Cost")).y - 16;
      look(k, { x: tr.x, y: top, w: tr.w, h: ch.y + ch.h - top }, 0, 0, 0.6);
      const home = { x: ch.x + ch.w * 0.6, y: ch.y + ch.h * 0.7 };
      cursorAt(k, home);
      moveTo(centre(rect(btn("Conversions"))), 0.4, 1.0);
      press(1.5);
      click(k, () => btn("Conversions"), 1.55);
      moveTo({ x: ch.x + ch.w * 0.06, y: ch.y + ch.h * 0.55 }, 2.4, 1.0);
      sweep(chart, 3.5, 2.6, 0.06, 0.94, 0.55);
      moveTo(centre(rect(btn("Cost"))), 6.3, 1.0);
      press(7.4);
      click(k, () => btn("Cost"), 7.45);
      moveTo(home, 7.8, 1.0);
      hold(k, 9.0);
    },
  },

  // 04 You decide: a recommendation's what-to-do, step by step
  "s-decide": {
    s: 0.66,
    size: STEP,
    nav: false,
    prep: (win) => {
      const b = recBtn(win, "SPEND_EFFICIENCY");
      if (!expanded(b)) b.click();
    },
    build: (k) => {
      const { win, rect, centre, moveTo, hoverOn } = k;
      const title = byText(one(win, "#recommendations"), "p", "What to do")!;
      const list = [...title.parentElement!.querySelectorAll<HTMLElement>("li")];
      const lr = rect(title.parentElement!);
      look(k, lr, 0, 0, 0.66, 0.5, 0.0);
      const home = centre(lr, 0.9, 0.12);
      cursorAt(k, home);
      list.slice(0, 3).forEach((li, i) => {
        moveTo(centre(rect(li), 0.3, 0.5), 0.5 + i * 1.4, 0.9);
        hoverOn(li, 1.1 + i * 1.4, 0.9);
      });
      look(k, lr, 0.8, 3.0, 0.66, 0.5, 0.35);
      look(k, lr, 4.6, 1.8, 0.66, 0.5, 0.0);
      moveTo(home, 4.6, 1.4);
      hold(k, 6.4);
    },
  },
};
