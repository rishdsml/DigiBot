"use client";

import { useId, useMemo, useState } from "react";
import { FAQS, HELP_TOPICS, type HelpTopic } from "@/lib/faq";
import { COMPANY_LINKS, LEGAL_LINKS } from "@/lib/site";
import { openSettings } from "./AppShell";
import { STATE_BTN, STATE_LINK, StateCard } from "./ErrorState";

/**
 * Help & feedback (after the Nodeka help centre): a search, topics, the answers, and ways to reach
 * the team. Every answer is the approved FAQ copy (lib/faq.ts); nothing here is new product claims.
 * Feedback has no endpoint yet, so it says plainly that it is kept on this device for now.
 */
const CONTACT = COMPANY_LINKS.find((l) => l.label === "Contact")!.href;
const PRIVACY = LEGAL_LINKS[0].href;

/** Answers that point somewhere get the way there under them (the answer text itself stays the approved copy). */
const NEXT_STEP: Record<string, { label: string; href?: string; settings?: "brief" }> = {
  "Is my advertising data secure?": { label: "Read the Privacy Policy", href: PRIVACY },
  "Is it suitable for agencies managing multiple clients?": { label: "Talk to us", href: CONTACT },
  "Can I receive performance alerts on WhatsApp?": { label: "Set up your morning brief", settings: "brief" },
};

export function HelpCentre() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<HelpTopic | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((f) => (!topic || f.topic === topic) && (!q || (f.q + " " + f.a.join(" ")).toLowerCase().includes(q)));
  }, [query, topic]);

  const heading = query.trim() ? `Results for “${query.trim()}”` : topic ? HELP_TOPICS.find((t) => t.id === topic)!.label : "Popular answers";

  return (
    <div className="mx-auto max-w-[880px]">
      <header className="pt-12 text-center sm:pt-16">
        <h1 className="text-[clamp(32px,4vw,44px)] font-semibold leading-[1.1] tracking-[-0.03em]">How can we help?</h1>
        <p className="mt-3 text-[16px] leading-6 dv-t-2">Search the answers, browse a topic, or reach the team directly.</p>
        <label htmlFor={`${id}-q`} className="sr-only">
          Search help
        </label>
        <div className="relative mx-auto mt-8 max-w-[520px]">
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 dv-t-2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12zM13.5 13.5 17 17" />
          </svg>
          <input id={`${id}-q`} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for answers or topics" className="field w-full pl-11" />
        </div>
      </header>

      <section aria-labelledby={`${id}-topics`} className="dv-surface mt-12 p-5 sm:p-6">
        <h2 id={`${id}-topics`} className="text-[16px] font-semibold leading-6">Browse by topic</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HELP_TOPICS.map((t) => {
            const n = FAQS.filter((f) => f.topic === t.id).length;
            const on = topic === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => setTopic(on ? null : t.id)}
                className={`dv-press flex flex-col items-start gap-6 rounded-[16px] p-4 text-left transition-[background-color,box-shadow] hover:-translate-y-0.5 ${on ? "bg-[var(--dv-primary-tint)] shadow-[0_0_0_1px_var(--color-indigo)]" : "bg-[var(--dv-subtle)] hover:shadow-[0_0_0_1px_var(--dv-line-strong)]"}`}
              >
                <span aria-hidden="true" className="dv-mark grid size-9 place-items-center rounded-[10px]">
                  <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d={t.icon} />
                  </svg>
                </span>
                <span>
                  <span className="block text-small font-semibold">{t.label}</span>
                  <span className="dv-d block">{n} answers</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby={`${id}-answers`} className="dv-surface mt-4 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <h2 id={`${id}-answers`} className="flex-1 text-[16px] font-semibold leading-6">{heading}</h2>
          {(topic || query) && (
            <button type="button" onClick={() => (setTopic(null), setQuery(""))} className="dv-chip dv-press rounded-full px-3 py-1 text-[13px] leading-5">
              Show all
            </button>
          )}
        </div>
        {shown.length ? (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {shown.map((f) => {
              const on = open === f.q;
              const panel = `${id}-${FAQS.indexOf(f)}`;
              return (
                <li key={f.q} className={`rounded-[16px] shadow-[0_0_0_1px_var(--dv-line)] ${on ? "md:col-span-2" : ""}`}>
                  <button type="button" aria-expanded={on} aria-controls={panel} onClick={() => setOpen(on ? null : f.q)} className="flex w-full items-start gap-3 p-4 text-left">
                    <svg viewBox="0 0 20 20" className="mt-0.5 size-[18px] shrink-0 dv-t-2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 2.5h5.5L15 6v11.5H6zM11.5 2.5V6H15M8.5 10h4M8.5 13h4" />
                    </svg>
                    <span className="min-w-0 flex-1">
                      <span className="block text-small font-semibold">{f.q}</span>
                      {!on && <span className="mt-1 block truncate dv-d">{f.a[0]}</span>}
                    </span>
                    <svg viewBox="0 0 16 16" className={`mt-0.5 size-4 shrink-0 dv-t-2 transition-transform duration-300 ${on ? "rotate-90" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                      <path d="m6 4 4 4-4 4" />
                    </svg>
                  </button>
                  <div id={panel} hidden={!on} className="px-4 pb-4 pl-[46px]">
                    {f.a.map((p) => (
                      <p key={p} className="max-w-[640px] text-[15px] leading-6 dv-t-2">
                        {p}
                      </p>
                    ))}
                    {NEXT_STEP[f.q] && <NextStep {...NEXT_STEP[f.q]} />}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <StateCard
            kind="search"
            size="sm"
            className="mt-4 rounded-[16px] bg-[var(--dv-subtle)] py-8"
            title={query.trim() ? `No answers for “${query.trim()}”` : "No answers in this topic"}
            body="Try another word, or ask the team directly. They read every message."
          >
            <button type="button" onClick={() => (setTopic(null), setQuery(""))} className={STATE_BTN}>
              Show all answers
            </button>
            <a href={CONTACT} target="_blank" rel="noopener noreferrer" className={STATE_LINK}>
              Contact the team
            </a>
          </StateCard>
        )}
      </section>

      <section aria-labelledby={`${id}-more`} className="dv-surface mt-4 p-5 sm:p-6">
        <h2 id={`${id}-more`} className="text-[16px] font-semibold leading-6">Still need help?</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <a href={CONTACT} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 rounded-[16px] p-4 shadow-[0_0_0_1px_var(--dv-line)] transition-transform hover:-translate-y-0.5">
            <Glyph d="M3.5 5.5h13v9h-13zM3.5 6l6.5 5 6.5-5" />
            <span className="min-w-0 flex-1">
              <span className="block text-small font-semibold">Contact the team</span>
              <span className="dv-d block">digitalmantra.in contact page</span>
            </span>
            <Next />
          </a>
          <a href="#feedback" className="group flex items-center gap-3 rounded-[16px] p-4 shadow-[0_0_0_1px_var(--dv-line)] transition-transform hover:-translate-y-0.5">
            <Glyph d="M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z" />
            <span className="min-w-0 flex-1">
              <span className="block text-small font-semibold">Send feedback</span>
              <span className="dv-d block">Tell us what would make this better</span>
            </span>
            <Next />
          </a>
        </div>
      </section>

      <Feedback />
    </div>
  );
}

const SAVED = "dm-feedback";
const MAX = 1000; // characters; the counter shows from 800

function Feedback() {
  const [text, setText] = useState("");
  const [kind, setKind] = useState("Idea");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const id = useId();

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setError("Write a few words first.");
    try {
      let prev: unknown[] = [];
      try {
        const v = JSON.parse(localStorage.getItem(SAVED) ?? "[]");
        if (Array.isArray(v)) prev = v;
      } catch {} // an unreadable earlier copy is replaced, not a reason to lose this one
      localStorage.setItem(SAVED, JSON.stringify([...prev, { kind, text: text.trim().slice(0, MAX), at: new Date().toISOString() }]));
    } catch {
      return setError("This browser didn't let us keep your feedback (its storage may be full or turned off). Copy it, and send it through Contact the team instead.");
    }
    setText("");
    setSaved(true);
  };

  return (
    <section id="feedback" aria-labelledby={`${id}-fb`} className="dv-surface mt-4 scroll-mt-28 p-5 sm:p-6">
      <h2 id={`${id}-fb`} className="text-[16px] font-semibold leading-6">Send feedback</h2>
      <form noValidate onSubmit={send} className="mt-4 flex flex-col gap-4">
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Feedback type</legend>
          {["Idea", "Something's wrong", "Question"].map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`dv-press rounded-full px-4 py-2 text-[13px] font-medium leading-5 ${kind === k ? "bg-[var(--color-indigo)] text-white" : "dv-chip"}`}>
              {k}
            </button>
          ))}
        </fieldset>
        <div className="flex flex-col gap-2" data-invalid={error ? "true" : undefined}>
          <label htmlFor={`${id}-t`} className="text-small font-medium">
            What would you like us to know?
          </label>
          <textarea
            id={`${id}-t`}
            rows={4}
            maxLength={MAX}
            value={text}
            onChange={(e) => (setText(e.target.value), setError(null), setSaved(false))}
            aria-invalid={error ? true : undefined}
            aria-describedby={[error && `${id}-err`, text.length >= MAX - 200 && `${id}-count`].filter(Boolean).join(" ") || undefined}
            className="field min-h-28 resize-y py-3"
          />
          {text.length >= MAX - 200 && (
            <p id={`${id}-count`} aria-live="polite" className={`text-small tabular-nums ${text.length >= MAX ? "text-gold-text" : "dv-t-2"}`}>
              {text.length >= MAX ? "That's the limit: " : ""}
              {text.length} / {MAX} characters
            </p>
          )}
          {error && (
            <p id={`${id}-err`} className="text-small text-gold-text">
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn btn-primary">
            Send feedback
          </button>
          {saved && (
            <p role="status" className="dv-d">
              Saved on this device. Feedback isn&rsquo;t connected to the team yet; for anything urgent, use the contact page.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}

function Glyph({ d }: { d: string }) {
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[var(--dv-subtle)] dv-t-2">
      <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </span>
  );
}

function Next() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 dv-t-2 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="m6 4 4 4-4 4" />
    </svg>
  );
}

function NextStep({ label, href, settings }: { label: string; href?: string; settings?: "brief" }) {
  const cls = "group mt-3 inline-flex h-11 items-center gap-1.5 text-[14px] font-medium dv-t-primary";
  const inner = (
    <>
      <span className="link-draw">{label}</span>
      <svg viewBox="0 0 16 16" className="size-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <path d="m6 4 4 4-4 4" />
      </svg>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={() => openSettings(settings)} className={cls}>
      {inner}
    </button>
  );
}