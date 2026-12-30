"use client";

import "@/components/dash-v3/dash-v3.css";
import "./feature-art.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { REDUCE } from "@/components/dash-v3/motion";

/**
 * A scene: a screen of the real dashboard (its own components, live), filmed as a product video.
 * A cursor uses the dashboard's own buttons, and the camera is driven by what the cursor does:
 * - it stays still while the cursor works inside the clear part of the screen;
 * - it follows when the cursor moves somewhere out of view (into the dissolve, or off an edge);
 * - it moves in only where the action needs a closer look: typing (tracking the caret from left to
 *   right), Digibot thinking, a figure or a finding being read; then it pulls back out.
 * The cursor sits in the dashboard's own coordinates, so it rides with the camera and never drifts
 * off what it is pointing at.
 *
 * - mode "view": plays while on screen (the big stages), from the first beat each time it returns.
 * - mode "hover": rests on the screen's first state and plays while its card (nearest .group) is
 *   hovered or focused (the overview tiles); it resets when the pointer leaves.
 * Reduced motion: never plays; the screen rests, fully readable.
 * The screen is inert: a picture of the product, skipped by keyboard and screen readers.
 */

type Pt = { fx?: number; fy?: number };
type Place = { ax?: number; ay?: number };
export type Kit = {
  q: (sel: string) => HTMLElement | null;
  qa: (sel: string) => HTMLElement[];
  /** the cursor moves to a point on an element; the camera follows only if that point is out of view */
  go: (el: Element | null | undefined, o?: Pt & { ms?: number }) => void;
  /** move in where the cursor is (no element), or on a point of an element (Digibot thinking) */
  closer: (el: Element | null | undefined, z: number, o?: Pt & Place & { ms?: number }) => void;
  /** typing: the camera holds close on a field and follows its caret from left to right */
  caret: (input: HTMLInputElement | null, z: number, ms?: number) => void;
  /** pull back out to full size around the cursor (the camera stays where the work is) */
  out: (ms?: number) => void;
  /** back to the top of the screen, unzoomed (the end of a loop) */
  home: (ms?: number) => void;
  /** the cursor presses; with an element, it clicks it */
  press: (el?: HTMLElement | null) => void;
  cursor: (shown: boolean) => void;
  /** run later within this beat (cleared when the scene stops) */
  at: (ms: number, fn: () => void) => void;
};
export type Beat = { ms: number; run: (k: Kit) => void };

const MOVE = 900; // a cursor move (ms)
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

export function Scene({
  mode = "view",
  design,
  ratio = 0.6,
  width = "max-w-[880px]",
  fill = false,
  late = false,
  rest = 1,
  beats,
  reset,
  children,
}: {
  mode?: "view" | "hover";
  /** lay the dashboard out at this width and scale it to fit (desktop only) */
  design?: number;
  /** screen height / width (ignored with fill) */
  ratio?: number;
  width?: string;
  /** fill the parent box (the overview tiles) */
  fill?: boolean;
  /** start the dissolve lower (the chat) */
  late?: boolean;
  /** the resting zoom (top left), so every tile shows its text at the same size */
  rest?: number;
  beats: Beat[];
  /** back to the first state */
  reset?: (k: Kit) => void;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, big: false });
  const [live, setLive] = useState(false);
  // one shot: where the camera is, where the cursor is (in the dashboard's pixels), and how long the move takes
  const [shot, setShot] = useState({ x: 0, y: 0, z: 1, px: 0, py: 0, ms: MOVE, ease: EASE });
  const [cur, setCur] = useState({ on: false, down: false });

  // measure the screen; phones and tablets keep the dashboard's own narrow layout, unscaled
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight, big: window.innerWidth >= 1024 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const D = size.big ? design : undefined;
  // the resting zoom is part of the screen's scale: the dashboard keeps its layout width, and the screen shows its top left
  const R = D ? rest : 1;
  const s = (D && size.w ? Math.min(1, size.w / D) : 1) * R;
  const H = fill ? size.h : size.w ? Math.max(size.w * ratio, D ? 0 : 420) : 0;
  const vw = (D ?? size.w) / R; // the screen, in the dashboard's own pixels
  const vh = H / s;
  // the part of the screen that is clear of the dissolve (the cursor works here without the camera moving)
  const clear = fill ? 0.72 : late ? 0.58 : 0.46;

  // the kit reads the latest sizes through a ref, so beats scheduled earlier stay correct
  const geo = useRef({ vw, vh, clear });
  useLayoutEffect(() => {
    geo.current = { vw, vh, clear };
  });
  const timers = useRef<number[]>([]);

  const [kit] = useState<Kit>(() => {
    const c0 = () => cam.current;
    /** an element's box in the dashboard's layout pixels (whatever the camera is doing) */
    const local = (el: Element) => {
      const c = c0()!;
      const cr = c.getBoundingClientRect();
      const t = cr.width / c.offsetWidth || 1;
      const r = el.getBoundingClientRect();
      return { x: (r.left - cr.left) / t, y: (r.top - cr.top) / t, w: r.width / t, h: r.height / t };
    };
    /** the camera that puts content point (px, py) at screen fraction (ax, ay), kept inside the content */
    const frame = (z: number, px: number, py: number, ax: number, ay: number) => {
      const c = c0()!;
      const { vw: W, vh: V } = geo.current;
      const x = Math.min(0, Math.max(W - c.offsetWidth * z, ax * W - z * px));
      // the content's bottom may rise into the clear part of the screen, so a field at the very bottom can be filmed close
      const { clear: C } = geo.current;
      const y = Math.min(0, Math.max(Math.min(0, C * V - c.offsetHeight * z), ay * V - z * py));
      return { x, y, z };
    };
    let now = { x: 0, y: 0, z: 1, px: 0, py: 0 };
    const commit = (n: typeof now, ms: number, ease = EASE) => {
      now = n;
      setShot({ ...n, ms, ease });
    };
    const pointOf = (el: Element, o: Pt = {}) => {
      const r = local(el);
      return { px: r.x + (o.fx ?? 0.5) * r.w, py: r.y + (o.fy ?? 0.5) * r.h };
    };
    return {
      q: (sel) => c0()?.querySelector<HTMLElement>(sel) ?? null,
      qa: (sel) => [...(c0()?.querySelectorAll<HTMLElement>(sel) ?? [])],
      go: (el, o = {}) => {
        if (!el || !c0()) return;
        const { px, py } = pointOf(el, o);
        const { vw: W, vh: V, clear: C } = geo.current;
        const sx = (now.x + now.z * px) / W;
        const sy = (now.y + now.z * py) / V;
        let cam2 = { x: now.x, y: now.y, z: now.z };
        // out of view: follow, keeping the zoom; only the axis that needs it moves
        if (sx < 0.08 || sx > 0.92 || sy < 0.08 || sy > C) {
          const f = frame(now.z, px, py, sx < 0.08 || sx > 0.92 ? 0.5 : sx, sy < 0.08 || sy > C ? C * 0.6 : sy);
          cam2 = f;
        }
        setCur((c) => ({ ...c, on: true }));
        commit({ ...cam2, px, py }, o.ms ?? MOVE);
      },
      closer: (el, z, o = {}) => {
        if (!c0()) return;
        const { vw: W, vh: V, clear: C } = geo.current;
        if (!el) {
          // zoom about the cursor: it stays where it is on screen (or a little higher, to show what it opened)
          const sx = (now.x + now.z * now.px) / W;
          const sy = (now.y + now.z * now.py) / V;
          const f = frame(z, now.px, now.py, o.ax ?? Math.min(0.75, Math.max(0.25, sx)), o.ay ?? Math.min(sy, C * 0.7));
          return commit({ ...f, px: now.px, py: now.py }, o.ms ?? 1200);
        }
        const { px, py } = pointOf(el, o);
        const f = frame(z, px, py, o.ax ?? 0.5, o.ay ?? C * 0.55);
        commit({ ...f, px: now.px, py: now.py }, o.ms ?? 1200);
      },
      caret: (input, z, ms = 240) => {
        if (!input || !c0()) return;
        // measure the typed text in the field's own font, so the camera sits just ahead of the caret
        const cs = getComputedStyle(input);
        const ctx = document.createElement("canvas").getContext("2d")!;
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const r = local(input);
        const tx = r.x + parseFloat(cs.paddingLeft) + ctx.measureText(input.value || input.placeholder.slice(0, 1)).width;
        const f = frame(z, Math.min(tx, r.x + r.w), r.y + r.h / 2, 0.32, geo.current.clear * 0.55);
        commit({ ...f, px: now.px, py: now.py }, ms, "linear");
      },
      out: (ms = 1200) => {
        if (!c0()) return;
        const { vw: W, vh: V, clear: C } = geo.current;
        const sx = (now.x + now.z * now.px) / W;
        const sy = (now.y + now.z * now.py) / V;
        const f = frame(1, now.px, now.py, Math.min(0.92, Math.max(0.08, sx)), Math.min(C, Math.max(0.08, sy)));
        commit({ ...now, ...f }, ms);
      },
      home: (ms = 1200) => commit({ ...now, x: 0, y: 0, z: 1 }, ms),
      press: (el) => {
        setCur((c) => ({ ...c, down: true }));
        timers.current.push(
          window.setTimeout(() => {
            setCur((c) => ({ ...c, down: false }));
            el?.click();
          }, 160),
        );
      },
      cursor: (on) => setCur((c) => ({ ...c, on })),
      at: (ms, fn) => void timers.current.push(window.setTimeout(fn, ms)),
    };
  });

  // the clock: beats in turn while on screen (view) or hovered (hover)
  const beatsRef = useRef(beats);
  const resetRef = useRef(reset);
  useLayoutEffect(() => {
    beatsRef.current = beats;
    resetRef.current = reset;
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const still = window.matchMedia(REDUCE).matches;
    let i = 0;
    let playing = false;
    const stop = () => {
      playing = false;
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
    const next = () => {
      if (!playing) return;
      const b = beatsRef.current[i % beatsRef.current.length];
      i++;
      b.run(kit);
      timers.current.push(window.setTimeout(next, b.ms));
    };
    const start = () => {
      if (still || playing) return;
      stop();
      playing = true;
      i = 0;
      resetRef.current?.(kit);
      kit.home(0);
      timers.current.push(window.setTimeout(next, 500)); // let a fresh screen settle first
    };
    const end = () => {
      stop();
      resetRef.current?.(kit);
      kit.home(0);
      kit.cursor(false);
    };

    // mount the dashboard pieces a little before they are seen, so they have loaded by then
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setLive(true), { rootMargin: "1200px 0px" });
    near.observe(el);

    if (mode === "hover") {
      const g = el.closest<HTMLElement>(".group") ?? el;
      g.addEventListener("pointerenter", start);
      g.addEventListener("pointerleave", end);
      g.addEventListener("focusin", start);
      g.addEventListener("focusout", end);
      return () => {
        near.disconnect();
        stop();
        g.removeEventListener("pointerenter", start);
        g.removeEventListener("pointerleave", end);
        g.removeEventListener("focusin", start);
        g.removeEventListener("focusout", end);
      };
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : end()), { threshold: 0.35 });
    io.observe(el);
    return () => {
      near.disconnect();
      io.disconnect();
      stop();
    };
  }, [mode, kit]);

  const glide = `transform ${shot.ms}ms ${shot.ease}`;
  const mask = late
    ? "[mask-image:linear-gradient(to_bottom,black_62%,rgb(0_0_0/0.6)_80%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_bottom,black_62%,rgb(0_0_0/0.6)_80%,transparent_98%)]"
    : fill
      ? "[mask-image:linear-gradient(to_bottom,black_38%,rgb(0_0_0/0.55)_64%,rgb(0_0_0/0.15)_84%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_bottom,black_38%,rgb(0_0_0/0.55)_64%,rgb(0_0_0/0.15)_84%,transparent_98%)]"
      : "[mask-image:linear-gradient(to_bottom,black_40%,rgb(0_0_0/0.6)_68%,transparent_96%)] [-webkit-mask-image:linear-gradient(to_bottom,black_40%,rgb(0_0_0/0.6)_68%,transparent_96%)]";
  // the cursor on screen: its point in the dashboard, through the camera (same move, same easing)
  const cx = shot.x + shot.z * shot.px;
  const cy = shot.y + shot.z * shot.py;

  return (
    // the scene's own clicks stay inside it: a tile is a link, and the browser follows a link even for a
    // button clicked inside it. (Only buttons are clicked here; cancelling does not undo their own handlers.)
    <div
      ref={host}
      onClick={(e) => {
        if (!(e.target as Element).closest("[inert]")) return; // a real click on the tile still opens it
        e.stopPropagation();
        e.preventDefault();
      }}
      className={`dv3 dv-stage ${fill ? "absolute inset-0" : `mx-auto w-full ${width}`}`}
    >
      <div
        ref={box}
        inert
        style={fill ? undefined : { height: H || undefined }}
        className={`relative overflow-hidden bg-[var(--dv-canvas)] ${fill ? "h-full rounded-[14px]" : "rounded-t-[20px]"} ${mask}`}
      >
        <div className="relative origin-top-left" style={{ width: D ?? "100%", height: vh || "100%", transform: s !== 1 ? `scale(${s})` : undefined }}>
          <div ref={cam} className="origin-top-left" style={{ transform: `translate(${shot.x}px, ${shot.y}px) scale(${shot.z})`, transition: glide }}>
            {live ? children : null}
          </div>
          {/* the cursor, over the screen; its size stays the same whatever the screen's scale */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            data-cursor
            className="pointer-events-none absolute left-0 top-0 drop-shadow-[0_2px_3px_rgb(35_36_46/0.3)]"
            style={{
              width: 22 / s,
              height: 22 / s,
              opacity: cur.on ? 1 : 0,
              transform: `translate(${cx}px, ${cy}px) scale(${cur.down ? 0.82 : 1})`,
              transformOrigin: "0 0",
              transition: `${glide}, opacity 0.3s ease`,
            }}
          >
            <path d="M4 2.5v17.2l4.6-4.4 3 6.7 3-1.3-3-6.6h6.3z" fill="#23242e" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>
        {fill ? (
          // the hero's frosting, at tile size, over the last 20% only (WebKit can draw a masked backdrop blur as a hard-edged block; see HeroV2)
          <>
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[20%] backdrop-blur-[1.5px] [mask-image:linear-gradient(to_bottom,transparent,black_60%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_60%)]" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[10%] backdrop-blur-[4px] [mask-image:linear-gradient(to_bottom,transparent,black_70%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_70%)]" />
          </>
        ) : (
          <>
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 backdrop-blur-[3px] [mask-image:linear-gradient(to_bottom,transparent,black_60%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_60%)] ${late ? "h-[14%]" : "h-[20%]"}`} />
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 backdrop-blur-[8px] [mask-image:linear-gradient(to_bottom,transparent,black_70%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_70%)] ${late ? "h-[8%]" : "h-[10%]"}`} />
          </>
        )}
      </div>
    </div>
  );
}
