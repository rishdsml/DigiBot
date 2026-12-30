"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";

/** True when the dashboard is rendered inside the product film: scroll reveals are off
 *  (the film's camera does the presenting) and content shows immediately. */
export const FilmMode = createContext(false);
/** While filming: the stage-level layer that screen-fixed UI (Digibot, its panel) renders into. */
export const FilmScreen = createContext<HTMLElement | null>(null);
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Dashboard motion (GSAP). Content renders fully without JS; motion only runs under
 * prefers-reduced-motion: no-preference and is reverted on unmount via useGSAP.
 *
 * Markup hooks:
 *  [data-reveal]        card enters once: fade + 16px rise, batched into a stagger
 *  [data-sev]           severity badge inside a revealed card: brief settle after the card
 *  [data-count]         number counts up once from 0 (data-format: inr | inr2 | int | pct)
 *  [data-bar]           bar grows from its baseline once (scaleX from 0)
 */
export const REDUCE = "(prefers-reduced-motion: reduce)";
const NO_REDUCE = "(prefers-reduced-motion: no-preference)";

export function formatNum(v: number, f: string) {
  if (f === "inr") return "₹" + Math.round(v).toLocaleString("en-IN");
  if (f === "inr2") return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (f === "pct") return `${v.toFixed(1)}%`;
  return Math.round(v).toLocaleString("en-IN");
}

export function useDashMotion(scope: RefObject<HTMLElement | null>) {
  const film = useContext(FilmMode);
  useGSAP(
    () => {
      if (film) return;
      const mm = gsap.matchMedia();
      mm.add(NO_REDUCE, () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-reveal]");
        gsap.set(cards, { autoAlpha: 0, y: 16 });
        ScrollTrigger.batch(cards, {
          start: "top 94%",
          once: true,
          onEnter: (batch) => {
            const tl = gsap.timeline();
            tl.to(batch, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.07, clearProps: "transform" });
            const sev = batch.flatMap((b) => [...b.querySelectorAll("[data-sev]")]);
            if (sev.length) tl.from(sev, { autoAlpha: 0, scale: 0.85, duration: 0.35, ease: "back.out(2)", stagger: 0.05 }, 0.25);
          },
        });

        gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
          const target = Number(el.dataset.count);
          const f = el.dataset.format ?? "int";
          const o = { v: 0 };
          el.textContent = formatNum(0, f);
          gsap.to(o, {
            v: target,
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 94%", once: true },
            onUpdate: () => (el.textContent = formatNum(o.v, f)),
            onComplete: () => (el.textContent = formatNum(target, f)),
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-bar]").forEach((el) => {
          gsap.from(el, { scaleX: 0, transformOrigin: "left center", duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 94%", once: true } });
        });
      });
      return () => mm.revert();
    },
    { scope },
  );
}

/** Motion tokens, mirrored from dash-v3.css (--dv-ease, --dv-fast/base/slow). */
export const EASE = { out: "expo.out", inOut: "power3.inOut", in: "power2.in" } as const;
export const DUR = { fast: 0.16, base: 0.26, slow: 0.42 } as const;
const reduced = () => typeof window !== "undefined" && window.matchMedia(REDUCE).matches;

/** A number that tweens to each new value from whatever it shows now. One tween at a time:
 *  a fast run of changes (hovering across the chart) retargets it, never stacks tweens. */
export function AnimatedNumber({ value, format }: { value: number; format: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef({ v: value });
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const o = shown.current;
      if (o.v === value || reduced()) {
        gsap.killTweensOf(o);
        o.v = value;
        el.textContent = formatNum(value, format);
        return;
      }
      gsap.to(o, { v: value, duration: 0.45, ease: "power3.out", overwrite: true, onUpdate: () => (el.textContent = formatNum(o.v, format)) });
    },
    { dependencies: [value, format] },
  );
  return <span ref={ref}>{formatNum(value, format)}</span>;
}

/** Height collapse that pulls down open and rolls back up, keeping content mounted while closing.
 *  No fade: the edge moves and the content travels with it (it slides down from just above as
 *  the height opens, and back up as it closes). Reversing mid-way continues from where it is. */
export function Collapse({ open, children, id, className = "", onOpened }: { open: boolean; children: ReactNode; id?: string; className?: string; onOpened?: (el: HTMLElement) => void }) {
  const [mounted, setMounted] = useState(open);
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const skip = useRef(open); // mounted already open: nothing to animate the first time
  if (open && !mounted) setMounted(true);

  useLayoutEffect(() => {
    const el = ref.current;
    const body = inner.current;
    if (!el || !body) return;
    if (skip.current) {
      skip.current = false;
      return;
    }
    const busy = gsap.isTweening(el);
    const from = busy ? el.offsetHeight : open ? 0 : el.offsetHeight;
    const fromY = busy ? Number(gsap.getProperty(body, "y")) : open ? -PULL : 0;
    gsap.killTweensOf([el, body]);
    if (reduced()) {
      gsap.set([el, body], { clearProps: "height,transform" });
      if (!open) setMounted(false);
      else onOpened?.(el);
      return;
    }
    if (open) {
      const d = DUR.slow + 0.08;
      gsap.fromTo(el, { height: from }, { height: "auto", duration: d, ease: "power3.out", clearProps: "height", onComplete: () => onOpened?.(el) });
      gsap.fromTo(body, { y: fromY }, { y: 0, duration: d, ease: "power3.out", clearProps: "transform" });
    } else {
      gsap.fromTo(el, { height: from }, { height: 0, duration: 0.32, ease: "power3.inOut", onComplete: () => setMounted(false) });
      gsap.fromTo(body, { y: fromY }, { y: -PULL, duration: 0.32, ease: "power3.inOut" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mounted]);

  return mounted ? (
    <div ref={ref} id={id} className={`overflow-hidden ${className}`}>
      <div ref={inner}>{children}</div>
    </div>
  ) : null;
}
const PULL = 24; // how far collapsing content travels with the edge (px)
/** Animates its own height whenever `dep` changes (a clamp opening, content swapping), so the
 *  layout below glides instead of jumping. Interrupting reverses from the current height. */
export function SmoothHeight({ dep, children, className = "", as: Tag = "div", ...rest }: { dep: unknown; children: ReactNode; className?: string; as?: "div" | "li" } & Record<string, unknown>) {
  const ref = useRef<HTMLElement>(null);
  const last = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const busy = gsap.isTweening(el);
    const from = busy ? el.offsetHeight : last.current;
    gsap.killTweensOf(el);
    el.style.height = "";
    const to = el.offsetHeight;
    last.current = to;
    if (from === null || from === to || reduced()) return;
    gsap.fromTo(el, { height: from }, { height: to, duration: DUR.slow, ease: EASE.out, clearProps: "height" });
  }, [dep]);
  const P = Tag as "div";
  return (
    <P ref={ref as RefObject<HTMLDivElement>} className={`overflow-hidden ${className}`} {...rest}>
      {children}
    </P>
  );
}

/** A fill that slides to the active option of a group (segmented control, nav tabs).
 *  Place inside the group; `active` is a selector for the current option. */
export function SlideThumb({ active, dep }: { active: string; dep: unknown }) {
  const ref = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const thumb = ref.current;
    const group = thumb?.parentElement;
    if (!thumb || !group) return;
    const place = (still: boolean) => {
      const el = group.querySelector<HTMLElement>(active);
      if (!el) {
        thumb.style.opacity = "0";
        return;
      }
      thumb.dataset.still = String(still || !placed.current);
      thumb.style.width = `${el.offsetWidth}px`;
      thumb.style.height = `${el.offsetHeight}px`;
      thumb.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
      thumb.style.opacity = "1";
      placed.current = true;
      if (thumb.dataset.still === "true") requestAnimationFrame(() => (thumb.dataset.still = "false"));
    };
    place(false);
    // a resize re-places without motion; the observer's own first call (on observe) is skipped,
    // or it would cancel the slide that place(false) just started
    let seen = false;
    const ro = new ResizeObserver(() => {
      if (seen) place(true);
      seen = true;
    });
    ro.observe(group);
    return () => ro.disconnect();
  }, [active, dep]);
  return <span ref={ref} aria-hidden="true" className="dv-thumb" style={{ opacity: 0 }} />;
}

/** Keeps the last loaded value while a new one loads, so refreshing never blanks the card.
 *  Returns [shown, busy]: show `shown`, dim while `busy`. */
export function useStale<T>(value: T | null, loading: boolean): [T | null, boolean] {
  const keep = useRef<T | null>(value);
  if (value !== null && !loading) keep.current = value;
  return [loading ? keep.current : value, loading && keep.current !== null];
}

/** Tweens a numeric series (and its axis max) from what is drawn to the new values, so switching
 *  metric or campaign morphs the line rather than redrawing it. Nulls (gaps) switch at once. */
export function useTweenedSeries(data: (number | null)[], max: number): [(number | null)[], number] {
  const [shown, setShown] = useState({ data, max });
  const cur = useRef({ data, max });
  const key = data.join(",") + "|" + max;
  useEffect(() => {
    const from = cur.current;
    const same = from.data.length === data.length && from.data.every((v, i) => (v === null) === (data[i] === null));
    if (!same || reduced()) {
      cur.current = { data, max };
      setShown(cur.current);
      return;
    }
    const a = from.data.slice();
    const am = from.max;
    const p = { t: 0 };
    const tw = gsap.to(p, {
      t: 1,
      duration: 0.6,
      ease: "power3.inOut",
      onUpdate: () => {
        const t = p.t;
        cur.current = { data: a.map((v, i) => (v === null ? null : v + ((data[i] as number) - v) * t)), max: am + (max - am) * t };
        setShown(cur.current);
      },
    });
    return () => {
      tw.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [shown.data, shown.max];
}