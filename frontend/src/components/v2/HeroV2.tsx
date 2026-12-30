"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { scrollToHash } from "@/components/Nav";
import { useAccountAction } from "@/lib/session";

gsap.registerPlugin(useGSAP);

/**
 * New landing · 1. Hero (SITE-COPY.md §1), recreated on Amplemarket's hero layout in our palette:
 * warm-neutral page, one large soft glow (steel blue + butter instead of peach) with faint curved
 * light lines, centred two-line headline, grey subline, one solid button, then a narrow product
 * list panel rising into the glow and fading at the bottom. No floating side cards.
 * The centre is the product itself: a film of the real dashboard (public/media/clips/hero-full.mp4).
 */

/** The hero film: muted, looping, always autoplays, and pauses only while scrolled out of view. */
function HeroFilm() {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    // React can leave a server-rendered video unmuted, and browsers block unmuted autoplay
    el.muted = true;
    el.defaultMuted = true;

    let visible = true;
    const play = () => {
      if (visible) el.play().catch(() => {});
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) play();
        else el.pause();
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    el.addEventListener("canplay", play);
    // if the browser still blocks it (Low Power Mode), start on the first tap or key press
    window.addEventListener("pointerdown", play);
    window.addEventListener("keydown", play);
    play();

    return () => {
      io.disconnect();
      el.removeEventListener("canplay", play);
      window.removeEventListener("pointerdown", play);
      window.removeEventListener("keydown", play);
    };
  }, []);
  return (
    <video
      ref={v}
      className="block aspect-video w-full"
      src="/media/clips/hero-full-web.mp4"
      poster="/media/clips/hero-full-poster.jpg"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-label="The DigitalMantra dashboard: account overview, the daily trend, Digibot answering what to fix first, and the recommendation it points to"
    />
  );
}

export function HeroV2() {
  const root = useRef<HTMLElement>(null);
  const action = useAccountAction("Sign up");

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // entrance: copy, then the panel rising, then rows one by one
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from("[data-h-in]", { autoAlpha: 0, y: 18, filter: "blur(6px)", duration: 0.8, stagger: 0.08 })
          .from("[data-h-panel]", { autoAlpha: 0, y: 60, duration: 1 }, 0.25);
      });

      // Scroll reveal (desktop): the hero pins; the copy recedes while the product
      // screen rises and widens into full view. Scrubbed, reversible. No tilt.
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const copyH = (root.current!.querySelector("[data-h-copy]") as HTMLElement).offsetHeight;
        // The stage slides up by the copy's height while the screen grows taller (680 → 1132 wide,
        // 16:9). Take back the space that leaves below the pin, so the hero ends where the screen
        // ends and the next section follows at the normal section spacing (was ~240px of blank).
        const stage = root.current!.querySelector("[data-h-stage]") as HTMLElement;
        const hStart = (Math.min(680, stage.clientWidth) * 9) / 16;
        const hEnd = (Math.min(1132, stage.clientWidth) * 9) / 16;
        gsap.set("[data-h-after]", { marginTop: hEnd - hStart - (copyH + 40), height: 0 });
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root.current, start: "top top", end: "+=110%", pin: "[data-h-pin]", scrub: 0.6, anticipatePin: 1 },
        });
        tl.to("[data-h-copy]", { y: -120, autoAlpha: 0, filter: "blur(6px)", duration: 0.45, ease: "power1.in" }, 0)
          .fromTo("[data-h-panel]", { maxWidth: 680 }, { maxWidth: 1132, duration: 1, ease: "power2.inOut" }, 0)
          .to("[data-h-stage]", { y: -(copyH + 40), duration: 1, ease: "power2.inOut" }, 0);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" aria-labelledby="hero-title" className="relative overflow-hidden bg-bg">
      {/* our own ground: a fine product grid fading out, over a steel-to-indigo horizon with a butter bloom */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgb(55_59_139/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(55_59_139/0.06)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_30%,black,transparent)]" />
      {/* white → blue → white, with eased stops (no hard start or end) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[300px] h-[1300px]" style={{ background: "linear-gradient(to bottom, rgba(185,207,240,0) 0%, rgba(185,207,240,0.04) 8%, rgba(185,207,240,0.16) 16%, rgba(185,207,240,0.36) 24%, rgba(185,207,240,0.6) 32%, rgba(185,207,240,0.82) 40%, rgba(185,207,240,0.95) 47%, rgba(185,207,240,1) 52%, rgba(185,207,240,0.95) 57%, rgba(185,207,240,0.82) 64%, rgba(185,207,240,0.6) 72%, rgba(185,207,240,0.36) 80%, rgba(185,207,240,0.16) 88%, rgba(185,207,240,0.04) 95%, rgba(185,207,240,0) 100%)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[620px] h-[640px] w-[1000px] -translate-x-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(243,229,174,0.6), rgba(243,229,174,0.25) 45%, rgba(243,229,174,0) 80%)" }} />
      <div data-h-pin className="relative mx-auto flex max-w-[1180px] flex-col items-center px-6 pt-[168px] text-center">
        <div data-h-copy className="flex flex-col items-center">
        <h1 id="hero-title" data-h-in className="text-balance text-[clamp(40px,4.8vw,72px)] font-medium leading-[1.02] tracking-[-0.045em] text-ink">
          <span className="sm:block">Know where your ad money is going,</span> <span className="sm:block">and where it should go next.</span>
        </h1>
        <p data-h-in className="mt-8 max-w-[640px] text-balance text-[18px] font-normal leading-[28px] text-ink/65 sm:text-[20px] sm:leading-[32px]">
          One AI analyst for Google Ads, Meta Ads and ChatGPT Ads. It finds the spend that isn&rsquo;t working, explains why, and
          tells you what to do about it.
        </p>
        <div data-h-in className="mt-10 flex flex-wrap justify-center gap-3">
          <a href={action.href} className="btn btn-primary">
            {action.label}
          </a>
          <a href="#how-it-works" onClick={scrollToHash} className="btn btn-secondary">
            See how it works
          </a>
        </div>
        </div>

        {/* the product screen, alone */}
        <div data-h-stage className="relative mt-20 w-full">
          {/* no shadow or frame: crisp at the top and sides, the screen dissolves into the page towards its foot, frosting as it fades. The product itself: a film of the real dashboard (Account Overview, the trend, Digibot,
              a recommendation and its keywords), not a mock. Plays only while on screen. */}
          <div
            data-h-panel
            className="relative mx-auto w-full max-w-[680px] overflow-hidden rounded-t-xl [mask-image:linear-gradient(to_bottom,black_40%,rgb(0_0_0/0.6)_68%,transparent_96%)] [-webkit-mask-image:linear-gradient(to_bottom,black_40%,rgb(0_0_0/0.6)_68%,transparent_96%)]"
          >
            <HeroFilm />
            {/* the foot frosts as it fades: a blur over the last 20% only, where the screen is already mostly faded. Some browsers and
                in-app web views (WebKit) ignore a mask on a backdrop blur and draw it as a hard-edged block; kept this low, that edge
                falls where there is almost nothing left to cut, and the -webkit- mask covers older WebKit. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[20%] backdrop-blur-[3px] [mask-image:linear-gradient(to_bottom,transparent,black_60%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_60%)]" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[10%] backdrop-blur-[8px] [mask-image:linear-gradient(to_bottom,transparent,black_70%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_70%)]" />
          </div>
        </div>
      </div>
      <div data-h-after />
      {/* the glow fades into the page instead of ending on a hard edge */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[340px] bg-gradient-to-b from-bg/0 to-bg" />
    </section>
  );
}