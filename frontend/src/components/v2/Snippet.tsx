"use client";

import { useEffect, useRef } from "react";

/**
 * A filmed loop of the real dashboard (rendered from /clips?shot=<id> into /media/snippets).
 * The film's size matches its slot, so it fills the slot exactly. Under reduced motion it rests on
 * its first frame.
 * - play="view" (default): plays while on screen. For the big stage films.
 * - play="hover": rests on its first frame and plays only while its card (the nearest `.group`) is
 *   hovered or focused; it rewinds when the pointer leaves. For small cards, so the page isn't
 *   playing everything at once.
 */
export function Snippet({ id, className = "", play = "view" }: { id: string; className?: string; play?: "view" | "hover" }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");

    if (play === "hover") {
      const host = v.closest<HTMLElement>(".group") ?? v.parentElement!;
      const start = () => !still.matches && v.play().catch(() => undefined);
      const stop = () => {
        v.pause();
        v.currentTime = 0;
      };
      host.addEventListener("pointerenter", start);
      host.addEventListener("pointerleave", stop);
      host.addEventListener("focusin", start);
      host.addEventListener("focusout", stop);
      return () => {
        host.removeEventListener("pointerenter", start);
        host.removeEventListener("pointerleave", stop);
        host.removeEventListener("focusin", start);
        host.removeEventListener("focusout", stop);
      };
    }

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !still.matches) v.play().catch(() => undefined);
        else v.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [play]);

  return (
    <video
      ref={ref}
      src={`/media/snippets/${id}.mp4`}
      poster={`/media/snippets/${id}.jpg`}
      muted
      loop
      playsInline
      preload={play === "hover" ? "none" : "metadata"}
      aria-hidden="true"
      tabIndex={-1}
      className={`block size-full object-cover ${className}`}
    />
  );
}
