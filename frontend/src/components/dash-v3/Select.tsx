"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import gsap from "gsap";

export type SelectOption = { value: string; label: string; disabled?: boolean };

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The dashboard's dropdown. Motion, after the reference recording, with no fades:
 * - the list pulls down from the field and rolls back up into it (dv-pop);
 * - a tinted highlight slides from option to option under the pointer or the arrow keys;
 * - pressing an option darkens the highlight to indigo and turns its text white;
 * - the picked label travels from the list up into the field while the list rolls away.
 * Keyboard: arrows, Home/End, Enter/Space, Esc, Tab, and typing a letter jumps to it.
 */
export function Select({
  value,
  onChange,
  options,
  label,
  placeholder = "Select",
  icon,
  className = "",
  menuClassName = "",
}: {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  label: string;
  placeholder?: string;
  icon?: ReactNode;
  className?: string;
  menuClassName?: string;
}) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pressed, setPressed] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const hl = useRef<HTMLSpanElement>(null);
  const picking = useRef(false);
  const shown = useRef(false);
  const sel = options.findIndex((o) => o.value === value);
  const current = options[sel];

  const firstEnabled = () => options.findIndex((o) => !o.disabled);
  const openMenu = (at = sel) => {
    setActive(at >= 0 && !options[at]?.disabled ? at : firstEnabled());
    setPressed(-1);
    setOpen(true);
  };
  // the pressed highlight stays while the list rolls up, so the label is seen leaving it
  const close = (focus = true) => {
    setOpen(false);
    if (focus) btn.current?.focus({ preventScroll: true });
  };

  // focus the list once it is open; close on a press outside
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => list.current?.focus({ preventScroll: true }));
    const out = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", out);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", out);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // the sliding highlight: moves to the active option; grows in from its row the first time
  useLayoutEffect(() => {
    const h = hl.current;
    const l = list.current;
    if (!h || !l) return;
    const el = l.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!open) {
      shown.current = false; // leave it where it is while the list rolls up
      return;
    }
    if (!el) return;
    const placing = !shown.current;
    shown.current = true;
    if (placing) {
      h.dataset.show = "false";
      h.style.transition = "none";
    }
    h.style.transform = `translateY(${el.offsetTop}px)`;
    h.style.height = `${el.offsetHeight}px`;
    if (placing) {
      void h.offsetHeight; // commit the position before the grow-in starts
      h.style.transition = "";
    }
    h.dataset.show = "true";
    // keep the active row in view inside a scrolling list
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < l.scrollTop) l.scrollTop = top - 6;
    else if (bottom > l.scrollTop + l.clientHeight) l.scrollTop = bottom - l.clientHeight + 6;
  }, [active, open]);

  /** The picked label travels from its row up into the field. */
  const fly = (i: number) => {
    const r = root.current;
    const l = list.current;
    const b = btn.current;
    if (!r || !l || !b || reduced()) return;
    const src = l.querySelector<HTMLElement>(`[data-i="${i}"] [data-fly]`);
    const dst = b.querySelector<HTMLElement>("[data-fly]");
    if (!src || !dst) return;
    const R = r.getBoundingClientRect();
    const s = src.getBoundingClientRect();
    const d = dst.getBoundingClientRect();
    const ghost = src.cloneNode(true) as HTMLElement;
    ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, {
      position: "absolute",
      left: `${s.left - R.left}px`,
      top: `${s.top - R.top}px`,
      margin: "0",
      whiteSpace: "nowrap",
      pointerEvents: "none",
      zIndex: "40",
      color: getComputedStyle(src).color,
    });
    r.appendChild(ghost);
    gsap.set([dst, src], { visibility: "hidden" });
    const to = getComputedStyle(dst).color;
    gsap.to(ghost, {
      x: d.left - s.left,
      y: d.top - s.top,
      color: to,
      duration: 0.46,
      ease: "power3.inOut",
      onComplete: () => {
        ghost.remove();
        gsap.set([dst, src], { clearProps: "visibility" });
      },
    });
  };

  const pick = (i: number) => {
    const o = options[i];
    if (!o || o.disabled || picking.current) return;
    picking.current = true;
    setActive(i);
    setPressed(i);
    // hold the pressed state for a beat so the darkening reads, then send it up
    window.setTimeout(() => {
      picking.current = false;
      if (o.value !== value) {
        fly(i);
        onChange(o.value);
      }
      close();
    }, reduced() ? 0 : 120);
  };

  const step = (from: number, dir: 1 | -1) => {
    const n = options.length;
    let i = from;
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      if (!options[i].disabled) return i;
    }
    return from;
  };

  const onListKey = (e: KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => step(a, 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => step(a, -1));
        break;
      case "Home":
        e.preventDefault();
        setActive(firstEnabled());
        break;
      case "End":
        e.preventDefault();
        setActive(step(0, -1));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        pick(active);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1) {
          const k = e.key.toLowerCase();
          const n = options.length;
          for (let j = 1; j <= n; j++) {
            const i = (active + j) % n;
            if (!options[i].disabled && options[i].label.toLowerCase().startsWith(k)) {
              setActive(i);
              break;
            }
          }
        }
    }
  };

  const listId = `${uid}-list`;

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${current?.label ?? placeholder}`}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openMenu();
          }
        }}
        className={`dv-control dv-select dv-press flex !h-11 items-center gap-2 !rounded-[14px] text-left font-medium ${icon ? "!pl-11" : "!pl-4"}`}
      >
        {icon && (
          <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 dv-t-2">
            {icon}
          </span>
        )}
        <span data-fly className={`block min-w-0 truncate ${current ? "" : "dv-t-2"}`}>
          {current?.label ?? placeholder}
        </span>
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 dv-t-2 transition-transform duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>

      <div data-open={open} inert={!open} className={`dv-float dv-pop absolute left-0 top-full z-30 mt-2 min-w-full rounded-[16px] p-1.5 ${menuClassName}`}>
        <div
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={active >= 0 ? `${uid}-o${active}` : undefined}
          onKeyDown={onListKey}
          onPointerLeave={() => setPressed(-1)}
          className="dv-menu relative max-h-[320px] overflow-y-auto outline-none"
        >
          <span ref={hl} aria-hidden="true" data-show="false" data-pressed={pressed >= 0 && pressed === active} className="dv-menu-hl">
            <i />
          </span>
          {options.map((o, i) => (
            <div
              key={o.value || `opt-${i}`}
              id={`${uid}-o${i}`}
              data-i={i}
              role="option"
              aria-selected={i === sel}
              aria-disabled={o.disabled || undefined}
              data-active={i === active}
              data-pressed={i === pressed}
              onPointerEnter={() => !o.disabled && setActive(i)}
              onPointerDown={(e) => {
                e.preventDefault(); // keep focus on the list
                if (!o.disabled) setPressed(i);
              }}
              onPointerLeave={() => pressed === i && setPressed(-1)}
              onClick={() => pick(i)}
              className="dv-option"
            >
              <span data-fly className="min-w-0 flex-1 truncate">{o.label}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="dv-option-check size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3.5 8.5 3 3 6-7" pathLength={1} />
              </svg>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
