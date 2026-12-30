"use client";

import { useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { useGSAP } from "@gsap/react";
import { useDashMotion, REDUCE, FilmMode, FilmScreen, SlideThumb } from "./motion";
import { createPortal } from "react-dom";
import { TrendChart } from "./TrendChart";
import { AISummary } from "./AISummary";
import { KPICards } from "./KPICards";
import { Recommendations } from "./Recommendations";
import { AvoidableSpend } from "./AvoidableSpend";
import { Settings } from "./Settings";
import { Select } from "./Select";
import { Digibot, DigibotArt, DigibotChat } from "./Digibot";
import { Notifications } from "./Notifications";
import { ProfileMenu } from "./ProfileMenu";
import { ACCOUNT } from "@/lib/dashboard-data";
import { formatCustomerId } from "@/lib/account-api";
import "./dash-v3.css";

gsap.registerPlugin(useGSAP, ScrollToPlugin);

const TABS = [
  { id: "account-overview", label: "Account Overview", icon: "overview" },
  { id: "trend", label: "Trend & Analysis", icon: "trend" },
  { id: "recommendations", label: "Recommendations", icon: "recs" },
] as const;

const DATE_RANGES = [
  { id: "LAST_7_DAYS", label: "Last 7 days" },
  { id: "LAST_30_DAYS", label: "Last 30 days" },
  { id: "THIS_MONTH", label: "This month" },
  { id: "LAST_MONTH", label: "Last month" },
  { id: "THIS_QUARTER", label: "This quarter" },
];

/** Connected accounts. Only the one account exists in the data we have; the selector is built to list more. */
export const ACCOUNTS: { id: string; name: string; platform: string; customerId: string | null }[] = [
  { id: "primary", name: ACCOUNT.name, platform: "Google Ads", customerId: ACCOUNT.customer_id },
];

const PLATFORM_NAMES: Record<string, string> = { google: "Google Ads", meta: "Meta Ads", chatgpt: "ChatGPT Ads" };

/** true only on the real dashboard, never on the landing page or a film */
const isLive = (film: unknown) => !film && window.location.pathname.startsWith("/dashboard");

/** the signed-up account on /dashboard; everywhere else the sample account is left as it is */
function useLiveAccount(base: (typeof ACCOUNTS)[number]) {
  const film = useContext(FilmMode);
  const [live, setLive] = useState<{ name: string; platform: string; customerId: string | null } | null>(null);

  useEffect(() => {
    if (!isLive(film)) return;
    const platform = localStorage.getItem("dm-platform") ?? "google";
    const id = "7731902845";
    setLive({
      name: "Admin",
      platform: PLATFORM_NAMES[platform] ?? "Google Ads",
      customerId: id && platform === "google" ? String(formatCustomerId(id) ?? id) : id,
    });
  }, [film]);

  return live ? { ...base, ...live } : base;
}

export function Dashboard() {
  const root = useRef<HTMLDivElement>(null);
  const [assistant, setAssistant] = useState(false);
  const [settings, setSettings] = useState(false);
  const [settingsSection, setSettingsSection] = useState<"profile" | "brief" | undefined>();
  const openSettings = (section?: "profile" | "brief") => {
    setSettingsSection(section);
    setSettings(true);
  };
  const [active, setActive] = useState<string>("account-overview");
  const [dateRange, setDateRange] = useState("LAST_7_DAYS");
  const [accountId, setAccountId] = useState(ACCOUNTS[0].id);
  useDashMotion(root);
  const film = useContext(FilmMode);
  const screen = useContext(FilmScreen);

  // filming: the film opens and closes the assistant from its timeline
  useEffect(() => {
    if (!film) return;
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ assistant?: boolean; active?: string; settings?: boolean }>).detail;
      if (d.assistant !== undefined) setAssistant(d.assistant);
      if (d.settings !== undefined) setSettings(d.settings);
      if (d.active) setActive(d.active); // the camera, not the window scroll, decides the section
    };
    window.addEventListener("dv:film", on);
    return () => window.removeEventListener("dv:film", on);
  }, [film]);

  useEffect(() => {
    if (film) return;
    const els = TABS.map((t) => document.getElementById(t.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-35% 0px -60% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [film]);

  // Arriving from another page (/dashboard#trend, or a notification's /dashboard#rec-CATEGORY): go there once loaded
  useEffect(() => {
    if (film) return;
    const h = window.location.hash.slice(1);
    if (!h) return;
    const t = window.setTimeout(() => (h.startsWith("rec-") ? openRec(h.slice(4)) : scrollToId(h)), 700); // after the sections have their data
    return () => window.clearTimeout(t);
  }, [film]);

  const account = useLiveAccount(ACCOUNTS.find((a) => a.id === accountId) ?? ACCOUNTS[0]);
  const section = TABS.find((t) => t.id === active)?.label ?? TABS[0].label;
  const rangeLabel = DATE_RANGES.find((r) => r.id === dateRange)?.label ?? dateRange;

  return (
    <div ref={root} className="dash dv3 relative isolate">
      <div aria-hidden="true" className="dv-ground" />

      <div>
        {!film && <TopNav active={active} accounts={ACCOUNTS} account={account} onAccount={setAccountId} onSettings={openSettings} onOpenRec={openRec} film={film} />}
        {/* filming with a screen layer: the nav is pinned to the screen; this invisible copy keeps its space in the page */}
        {film && screen && (
          <div aria-hidden="true" className="invisible">
            <TopNav active={active} accounts={ACCOUNTS} account={account} onAccount={setAccountId} onSettings={openSettings} onOpenRec={openRec} film={film} />
          </div>
        )}

        <main className="dash-wrap pb-32">
          <section id="account-overview" aria-labelledby="h-overview" className="scroll-mt-28 pt-8 lg:pt-10">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <SectionHead id="h-overview" title="Account Overview" sub="Your account at a glance." />
              <PeriodControls dateRange={dateRange} onDateRange={setDateRange} />
            </div>
            <div className="mt-8 grid gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
              <KPICards dateRange={dateRange} />
              <AISummary dateRange={dateRange} />
            </div>
            <AvoidableSpend dateRange={dateRange} onOpen={() => openRec("ZERO_CONVERSION_SPEND")} />
          </section>

          <section id="trend" aria-labelledby="h-trend" className="scroll-mt-28 pt-16">
            <SectionHead id="h-trend" title="Trend & Analysis" sub="Daily performance across your account." />
            <div className="mt-8">
              <TrendChart dateRange={dateRange} controls={<DateRangeSelect dateRange={dateRange} onDateRange={setDateRange} />} />
            </div>
          </section>

          <section id="recommendations" aria-labelledby="h-recs" className="scroll-mt-28 pt-16">
            <SectionHead id="h-recs" title="Recommendations" sub="What the agents suggest you do next." />
            <Recommendations dateRange={dateRange} />
          </section>
        </main>
      </div>

      {(() => {
        const fixed = (
          <>
            {film && screen && <TopNav active={active} accounts={ACCOUNTS} account={account} onAccount={setAccountId} onSettings={openSettings} onOpenRec={openRec} film={film} />}
            {(!film || screen) && <Digibot film={film} hidden={assistant || settings} onOpen={() => setAssistant(true)} />}
            <Settings open={settings} onClose={() => setSettings(false)} account={account} section={settingsSection} />

            <AssistantDrawer
              open={assistant}
              onClose={() => setAssistant(false)}
              context={[
                { k: "Account", v: `${account.name} · ${account.platform}` },
                { k: "Date range", v: rangeLabel },
                { k: "Viewing", v: section },
              ]}
            />
          </>
        );
        return screen ? createPortal(fixed, screen) : fixed;
      })()}
    </div>
  );
}

/** Scroll to a recommendation row, then open it (its detail brings itself into view once open). */
function openRec(category: string) {
  const row = document.querySelector<HTMLElement>(`[data-flip-id="rec-${category}"]`);
  const open = () => window.dispatchEvent(new CustomEvent("dv:open-rec", { detail: category }));
  // not in this period's list (an old link): go to the list, which says the recommendation is gone
  if (!row) {
    const list = document.getElementById("recommendations");
    return list ? scrollToEl(list, open) : open();
  }
  scrollToEl(row, open);
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) scrollToEl(el);
}

function scrollToEl(el: HTMLElement, after?: () => void) {
  const header = document.querySelector<HTMLElement>("[data-dash-header]")?.offsetHeight ?? 80;
  const y = el.getBoundingClientRect().top + window.scrollY - header - 24;
  const d = window.matchMedia(REDUCE).matches ? 0 : gsap.utils.clamp(0.5, 1.1, Math.abs(y - window.scrollY) / 3000);
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: d, ease: "power3.inOut", overwrite: true, onComplete: after, onInterrupt: after });
}

type Acct = (typeof ACCOUNTS)[number];

/** Top navigation: the landing nav's glass pill, carrying the dashboard's sections and controls. */
export function TopNav({
  active, accounts: baseAccounts = ACCOUNTS, account: baseAccount = ACCOUNTS[0], onAccount = () => {}, onSettings, onOpenRec, page = "dashboard", film = false,
}: {
  onSettings: (section?: "profile" | "brief") => void;
  active: string;
  accounts?: Acct[];
  account?: Acct;
  onAccount?: (id: string) => void;
  /** a notification was picked: on the dashboard it opens in place, elsewhere it goes there */
  onOpenRec?: (c: string) => void;
  /** off the dashboard the section tabs are plain links back to it */
  page?: "dashboard" | "other";
  film?: boolean;
}) {
  const account = useLiveAccount(baseAccount);
  const accounts = baseAccounts.map((a) => (a.id === account.id ? account : a));
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pickRec = onOpenRec ?? ((c: string) => router.push(`/dashboard#rec-${c}`));

  useEffect(() => {
    if (!picker && !menu) return;
    const away = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setPicker(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPicker(false);
      setMenu(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [picker, menu]);

  const go = (id: string) => (e: React.MouseEvent) => {
    if (page !== "dashboard") return; // a normal link to /dashboard#id
    e.preventDefault();
    setMenu(false);
    scrollToId(id);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <header data-dash-header className="sticky top-0 z-40 px-gutter pt-4">
      {/* the landing's own nav pill in its scrolled state (globals.css .nav-bar): same width, padding, radius and glass */}
      <div data-scrolled="true" className="nav-bar flex items-center gap-2">
        {/* the dashboard is home: on it the logo goes back to the top; anywhere else (Help, Campaigns) it opens the dashboard */}
        <Link
          href="/dashboard"
          aria-label="DigitalMantra, dashboard"
          onClick={(e) => {
            if (page !== "dashboard") return;
            e.preventDefault();
            setMenu(false);
            setPicker(false);
            const d = window.matchMedia(REDUCE).matches ? 0 : gsap.utils.clamp(0.5, 1.1, window.scrollY / 3000);
            gsap.to(window, { scrollTo: { y: 0, autoKill: true }, duration: d, ease: "power3.inOut", overwrite: true });
            history.replaceState(null, "", location.pathname);
          }}
          className="shrink-0"
        >
          <Image src="/digitalmantra-logo.webp" alt="DigitalMantra" width={968} height={258} priority className="h-8 w-auto" />
        </Link>

        <nav aria-label="Dashboard sections" data-thumb-nav className="mx-auto hidden items-center gap-1 lg:flex">
          <SlideThumb active="[aria-current='true']" dep={active} />
          {TABS.map((t) => (
            <a
              key={t.id}
              href={page === "dashboard" ? `#${t.id}` : `/dashboard#${t.id}`}
              aria-current={active === t.id ? "true" : undefined}
              onClick={go(t.id)}
              className="dv-tab rounded-[12px] px-4 py-2.5 text-small font-medium"
            >
              {t.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <div ref={wrap} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setPicker((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={picker}
              className="dv-press flex h-11 items-center gap-2.5 rounded-[12px] pl-1.5 pr-3 text-left hover:bg-ink/[0.05]"
            >
              <span aria-hidden="true" className="dv-mark grid size-8 shrink-0 place-items-center rounded-full text-caption font-semibold">{account.name[0]}</span>
              <span className="min-w-0">
                <span className="block text-small font-semibold leading-[1.3]">{account.name}</span>
                <span className="block text-caption leading-[1.3] dv-t-2">{account.platform} · {account.customerId ?? "ID unavailable"}</span>
              </span>
              <Chevron className={`size-4 shrink-0 dv-t-2 transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${picker ? "rotate-180" : ""}`} />
            </button>
            {/* always mounted so it can fade and settle in and out (dv-pop) */}
            {(
              <ul role="listbox" aria-label="Connected accounts" data-open={picker} inert={!picker} className="dv-float dv-pop absolute right-0 top-full z-10 mt-2 w-72 rounded-[16px] p-1.5">
                {accounts.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={a.id === account.id}
                      onClick={() => {
                        onAccount(a.id);
                        setPicker(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-[12px] p-2 text-left transition-colors hover:bg-surface/70 aria-selected:bg-[var(--dv-primary-tint)]"
                    >
                      <span aria-hidden="true" className="dv-mark grid size-8 shrink-0 place-items-center rounded-full text-caption font-semibold">{a.name[0]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-small font-medium">{a.name}</span>
                        <span className="block truncate text-caption text-ink-muted">{a.platform} · {a.customerId ?? "Customer ID unavailable"}</span>
                      </span>
                      {a.id === account.id && <CheckIcon />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-line sm:block" />
          <Notifications film={film} onOpenRec={pickRec} onSettings={() => onSettings("brief")} />
          <ProfileMenu onSettings={() => onSettings()} account={account} />
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-controls="dash-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            className="dv-press grid size-11 place-items-center rounded-[12px] dv-t-2 hover:bg-ink/[0.05] lg:hidden"
          >
            <SideIcon name="menu" className="size-5" />
          </button>
        </div>
      </div>

      {/* Below lg: the same sections and the account, in a sheet under the bar */}
      <div id="dash-menu" data-open={menu} inert={!menu} style={{ ["--dv-pop-origin" as string]: "top center" }} className="dv-pop glass absolute inset-x-gutter top-full mx-auto mt-2 max-w-[calc(var(--container-nav)-64px)] rounded-[24px] p-2 lg:hidden">
        <nav aria-label="Dashboard sections (menu)" className="flex flex-col">
          {TABS.map((t) => (
            <a key={t.id} href={page === "dashboard" ? `#${t.id}` : `/dashboard#${t.id}`} aria-current={active === t.id ? "true" : undefined} onClick={go(t.id)} className="dv-tab flex h-12 items-center rounded-[12px] px-4 text-body font-medium">
              {t.label}
            </a>
          ))}
        </nav>
        <div className="mt-2 flex items-center gap-3 border-t border-line px-4 pb-2 pt-4 sm:hidden">
          <span aria-hidden="true" className="dv-mark grid size-8 shrink-0 place-items-center rounded-full text-caption font-semibold">{account.name[0]}</span>
          <span>
            <span className="block text-small font-semibold">{account.name}</span>
            <span className="block text-caption dv-t-2">{account.platform} · {account.customerId ?? "ID unavailable"}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
type WinMode = "normal" | "min" | "max";

/**
 * Digibot's window, after Gmail's draft window: it opens at its usual size in the corner, can be
 * minimised to its title bar (the conversation is kept), enlarged to a big window under the nav
 * (never full screen), or sized by dragging its top-left corner. It never blocks the page, so
 * the dashboard stays usable beside it.
 */
export function AssistantDrawer({ open, onClose, context, onGo }: { open: boolean; onClose: () => void; context: { k: string; v: string }[]; /** off the dashboard: where a "show me" link goes */ onGo?: (id: string) => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<WinMode>("normal");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null); // null: the default size
  const [resizing, setResizing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && panel.current?.contains(document.activeElement) && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  // every new opening starts as a normal window
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setMode("normal");
  }

  const startResize = (e: React.PointerEvent) => {
    const el = panel.current;
    if (!el) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    const x0 = e.clientX;
    const y0 = e.clientY;
    const maxW = window.innerWidth - 64;
    const maxH = window.innerHeight - 112; // stays under the nav
    setResizing(true);
    const move = (ev: PointerEvent) =>
      setSize({
        w: Math.round(Math.min(maxW, Math.max(360, r.width + (x0 - ev.clientX)))),
        h: Math.round(Math.min(maxH, Math.max(420, r.height + (y0 - ev.clientY)))),
      });
    const up = () => {
      setResizing(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const dims =
    mode === "min"
      ? { width: "min(320px, calc(100vw - 32px))", height: "72px" }
      : mode === "max"
        ? { width: "min(960px, calc(100vw - 32px))", height: "calc(100dvh - 120px)" }
        : size
          ? { width: `min(${size.w}px, calc(100vw - 32px))`, height: `min(${size.h}px, calc(100dvh - 32px))` }
          : undefined; // the original size, from the classes

  return (
    <div aria-hidden={!open} className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      <div data-open={open} className="dv-panel-shadow absolute bottom-4 right-4 sm:bottom-8 sm:right-8">
      <div
        ref={panel}
        role="dialog"
        aria-modal="false"
        aria-labelledby="assistant-title"
        tabIndex={-1}
        data-open={open}
        data-mode={mode}
        data-resizing={resizing}
        inert={!open}
        style={dims}
        className={`dv-panel pointer-events-auto relative flex h-[min(680px,calc(100dvh-32px))] w-[min(420px,calc(100vw-32px))] flex-col overflow-hidden rounded-[24px] bg-raised outline-none sm:h-[min(680px,calc(100dvh-64px))] ${resizing ? "select-none" : ""}`}
      >
        {mode === "normal" && <span aria-hidden="true" onPointerDown={startResize} className="dv-resize hidden sm:block" title="Drag to resize" />}
        <div
          className={`dv-rule flex items-center gap-3 border-b px-6 py-4 ${mode === "min" ? "cursor-pointer border-transparent px-4 py-3" : ""}`}
          onClick={mode === "min" ? () => setMode("normal") : undefined}
        >
          <span className={`grid shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#eef3fb_0%,#d6e3f6_50%,#b9cff0_100%)] shadow-[0_0_0_1px_rgb(55_59_139/0.14)] ${mode === "min" ? "size-10" : "size-12"}`}>
            <DigibotArt className={mode === "min" ? "size-7" : "size-9"} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="assistant-title" className="text-[16px] font-semibold leading-6">Digibot</h2>
            <p className="dv-d">AI Assistant</p>
          </div>
          <WinButton
            label={mode === "min" ? "Restore assistant" : "Minimise assistant"}
            onClick={(e) => {
              e.stopPropagation();
              setMode(mode === "min" ? "normal" : "min");
            }}
            d={mode === "min" ? "M4 10l4-4 4 4" : "M4 8h8"}
          />
          <WinButton
            label={mode === "max" ? "Exit enlarged view" : "Enlarge assistant"}
            className="hidden sm:grid"
            onClick={(e) => {
              e.stopPropagation();
              setMode(mode === "max" ? "normal" : "max");
            }}
            d={mode === "max" ? "M6.5 3v3.5H3M9.5 13V9.5H13" : "M9.5 3H13v3.5M6.5 13H3V9.5"}
          />
          <WinButton
            label="Close assistant"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            d="m4 4 8 8M12 4l-8 8"
          />
        </div>
        <div hidden={mode === "min"} className="contents">
        <DigibotChat
          context={context}
          onGo={(id) => {
            onClose();
            if (onGo) return onGo(id);
            window.setTimeout(() => scrollToId(id), 320);
          }}
        />
        </div>
      </div>
      </div>
    </div>
  );
}

function WinButton({ label, d, onClick, className = "grid" }: { label: string; d: string; onClick: (e: React.MouseEvent) => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={`${className} size-9 shrink-0 place-items-center rounded-[10px] dv-t-2 transition-colors hover:bg-ink/[0.05] hover:text-ink`}>
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  );
}

/** Period and sync status, at the top right of the page: where people expect to change the period. */
/** The page's one date range, as a select (overview header and trend card show the same state). */
function DateRangeSelect({ dateRange, onDateRange }: { dateRange: string; onDateRange: (v: string) => void }) {
  return (
      <Select
        label="Date range"
        value={dateRange}
        onChange={onDateRange}
        options={DATE_RANGES.map((r) => ({ value: r.id, label: r.label }))}
        icon={<SideIcon name="calendar" className="size-[18px]" />}
        className="w-full sm:w-[184px]"
      />
  );
}

function PeriodControls({ dateRange, onDateRange }: { dateRange: string; onDateRange: (v: string) => void }) {
  const film = useContext(FilmMode);
  const [synced, setSynced] = useState("Unavailable");

  useEffect(() => {
    if (!isLive(film)) return;
    setSynced(new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }));
  }, [film]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <DateRangeSelect dateRange={dateRange} onDateRange={onDateRange} />
      <p className="dv-chip flex h-11 items-center whitespace-nowrap rounded-[14px] px-4 text-[13px] leading-[1.4]">
        Last synced&nbsp;<span className="font-medium">{synced}</span>
      </p>
    </div>
  );
}

/** The heading carries the hierarchy; the subtitle explains it. */
function SectionHead({ id, title, sub }: { id: string; title: string; sub: string }) {
  return (
    <div>
      <h2 id={id} className="text-[26px] font-semibold leading-8 tracking-[-0.02em]">{title}</h2>
      <p className="mt-1 text-[15px] leading-6 dv-t-2">{sub}</p>
    </div>
  );
}

function SideIcon({ name, className = "" }: { name: string; className?: string }) {
  const paths: Record<string, string> = {
    overview: "M3 3h6v6H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 11h6v6H3z",
    trend: "M3 16V4M3 16h14M6 12l3-3 3 2 4-5",
    recs: "M10 2.5a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9zM8 16.5h4",
    assistant: "M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z",
    help: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8 8a2 2 0 1 1 3 1.7c-.7.4-1 .8-1 1.5M10 14h.01",
    profile: "M10 10a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3.5 17c.6-3 3-4.5 6.5-4.5s5.9 1.5 6.5 4.5",
    collapse: "M12 4l-6 6 6 6",
    menu: "M3 5h14M3 10h14M3 15h14",
    calendar: "M4 5.5h12a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1zM3 9h14M7 3.5v3M13 3.5v3",
    brief: "M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5z",
  };
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={paths[name]} />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="dv-t-primary size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

export function Chevron({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}