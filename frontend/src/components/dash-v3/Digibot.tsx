"use client";

import { Fragment, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FilmMode, REDUCE } from "./motion";
import { devFailure } from "@/lib/dashboard-api";
import { signOut, TOKEN_KEY } from "@/lib/session";
import { DigibotOops } from "@/components/DigibotOops";
import { BUSY_WAIT, RetryButton, STATE_BTN, errorKind, type ErrorKind } from "./ErrorState";

/**
 * Digibot: the dashboard assistant's character. An original robot drawn in the brand palette
 * (indigo body, steel-white face, butter antenna light). Still at rest; on hover or focus of its
 * button it waves its right arm and blinks once. Reduced motion: no wave, no blink, no pop-in.
 */
export function DigibotArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`dv-bot ${className ?? ""}`}>
      {/* antenna */}
      <path d="M32 11V6" stroke="#2b2e70" strokeWidth="2.5" strokeLinecap="round" />
      <circle className="dv-bot-light" cx="32" cy="5" r="3.2" fill="#d0ae3e" />
      {/* ears */}
      <rect x="9.5" y="19" width="5" height="11" rx="2.5" fill="#2b2e70" />
      <rect x="49.5" y="19" width="5" height="11" rx="2.5" fill="#2b2e70" />
      {/* left arm, resting */}
      <rect x="13" y="40" width="6.5" height="13" rx="3.25" fill="#373b8b" transform="rotate(14 16 41)" />
      {/* body */}
      <rect x="19" y="37" width="26" height="20" rx="9" fill="#2b2e70" />
      <circle cx="32" cy="46.5" r="3" fill="#f3e5ae" />
      {/* right arm: waves on hover */}
      <g className="dv-bot-arm">
        <rect x="44.5" y="40" width="6.5" height="13" rx="3.25" fill="#373b8b" transform="rotate(-14 48 41)" />
      </g>
      {/* head */}
      <rect x="13" y="10" width="38" height="29" rx="11" fill="#373b8b" />
      <rect x="18" y="15" width="28" height="19" rx="8" fill="#eef3fb" />
      <g className="dv-bot-eyes" fill="#2b2e70">
        <ellipse cx="26.5" cy="23.5" rx="2.6" ry="3.2" />
        <ellipse cx="37.5" cy="23.5" rx="2.6" ry="3.2" />
      </g>
      <circle cx="22.5" cy="28.5" r="1.8" fill="#f3e5ae" />
      <circle cx="41.5" cy="28.5" r="1.8" fill="#f3e5ae" />
      <path d="M29 28.6q3 2.6 6 0" fill="none" stroke="#2b2e70" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const SEEN = "digibot-greeted";

export function Digibot({ hidden, onOpen, film = false }: { hidden: boolean; onOpen: () => void; film?: boolean }) {
  const [hello, setHello] = useState(false);
  const [tucked, setTucked] = useState(false);

  // Scrolling down tucks Digibot to the right edge so it stops covering what you're reading. It
  // slides back in as soon as you scroll up, reach the end of the page, or stop scrolling for a
  // moment, so it never stays stuck at the edge (a nav jump or the last screen used to leave it there).
  useEffect(() => {
    if (film) return; // filming: no page scroll, nothing to tuck
    let last = window.scrollY;
    let settle = 0;
    const show = () => setTucked(false);
    const onScroll = () => {
      const y = window.scrollY;
      window.clearTimeout(settle);
      settle = window.setTimeout(show, 650); // scrolling stopped: slide back in
      const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (y <= 160 || atEnd) {
        show();
        last = y;
        return;
      }
      if (Math.abs(y - last) < 8) return;
      setTucked(y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener("scroll", onScroll);
    };
  }, [film]);

  // Say hi once per session, a moment after the page settles; it tucks itself away after a while.
  useEffect(() => {
    if (film || sessionStorage.getItem(SEEN)) return; // filming: no greeting on a real-time timer
    const show = setTimeout(() => setHello(true), 1400);
    const hide = setTimeout(() => setHello(false), 12000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [film]);

  const dismiss = () => {
    sessionStorage.setItem(SEEN, "1");
    setHello(false);
  };
  const open = () => {
    dismiss();
    onOpen();
  };

  return (
    <div
      data-tucked={tucked}
      style={{ pointerEvents: "none" }}
      className={`dv-dock fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-8 sm:right-8 ${
        hidden ? "pointer-events-none translate-y-2 opacity-0" : ""
      }`}
    >
      <div data-show={hello && !hidden} style={{ pointerEvents: hello && !hidden ? "auto" : "none" }} role="status" className="dv-hello relative w-[248px] rounded-[16px] bg-raised p-4 pr-10">
        <p className="text-[15px] font-semibold leading-6">Hey! I&apos;m Digibot.</p>
        <p className="mt-1 text-[14px] leading-[22px] dv-t-2">I&apos;ll help you read your account, campaigns and what to fix first.</p>
        <button type="button" onClick={open} className="link-draw mt-2 text-[14px] font-medium dv-t-primary">
          Say hello
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss Digibot's greeting"
          className="absolute right-2 top-2 grid size-8 place-items-center rounded-[10px] dv-t-2 hover:bg-ink/[0.05] hover:text-ink"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>

      <button type="button" onClick={open} style={{ pointerEvents: hidden ? "none" : "auto" }} aria-label="Open Digibot, your AI assistant" className="dv-bot-btn">
        <DigibotArt className="size-[46px] sm:size-[52px]" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * DigibotChat: the conversation inside the assistant drawer.
 *
 * Doherty threshold: the question is echoed at once and Digibot's first step shows in the same
 *   frame, so there is a visible response well under 400ms; each later step lands within 650ms.
 * Labor illusion: the steps say what is actually being done with the question. Until the assistant
 *   is connected that is only reading it and attaching the dashboard's context; the live service
 *   can stream its real steps into the same list. No step names work that isn't happening.
 * Peak-end rule: the thread ends on a clear answer, a cheer from Digibot and one useful next action,
 *   not on a spinner.
 * ---------------------------------------------------------------------------------------------- */
type Step = { label: string; done: boolean };
type Reply = { analysis: string[]; recommendations: string[]; suggested_questions: string[] };
type Msg = { id: number; role: "user" | "bot"; text?: string; reply?: Reply; steps?: Step[]; final?: boolean; error?: ErrorKind; question?: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const ANSWER_TIMEOUT = 60_000; // the agent takes about 10 seconds; give up after a minute
// shown while the agent works (usually 10–15 seconds); the last one stays until the answer arrives
const STEP_LABELS = [
  "Analysing your question",
  "Choosing what to check",
  "Reading your campaign data",
  "Comparing spend and conversions",
  "Working out what to do next",
  "Writing your answer",
];
const STEP_AT = [500, 2500, 4500, 7000, 9500, 12000]; // ms after asking

const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** asks the reporting agent; on failure it throws the kind of error the chat should show */
async function askAgent(message: string): Promise<Reply> {
  const stop = new AbortController();
  const timer = window.setTimeout(() => stop.abort(), ANSWER_TIMEOUT);
  try {
    const res = await fetch(`${API_URL}/agent/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY) ?? ""}` },
      body: JSON.stringify({ message }),
      signal: stop.signal,
    });
    if (!res.ok) {
      const kind: ErrorKind = res.status === 401 ? "session" : res.status === 403 ? "denied" : res.status === 429 ? "busy" : "failed";
      throw kind;
    }
    let data = await res.json();
    if (typeof data === "string") data = JSON.parse(data); // in case the agent hands back JSON as text
    const reply = { analysis: list(data?.analysis), recommendations: list(data?.recommendations), suggested_questions: list(data?.suggested_questions) };
    if (!reply.analysis.length && !reply.recommendations.length) throw "failed" as ErrorKind;
    return reply;
  } catch (e) {
    if (typeof e === "string") throw e;
    throw (stop.signal.aborted ? "slow" : "failed") as ErrorKind;
  } finally {
    window.clearTimeout(timer);
  }
}

const MAX_Q = 500; // characters in one question; the counter shows from 400

/** what Digibot says when it can't answer, by what went wrong: one line, one reason, one way on */
const CHAT_ERROR: Record<ErrorKind, { title: string; body: string }> = {
  offline: { title: "You're offline", body: "Your question is kept here. Send it again once you're connected." },
  session: { title: "Your session has ended", body: "Sign in again and ask me once more. Nothing in your account has changed." },
  denied: { title: "I can't see this account", body: "This sign-in doesn't have access to the account's data in Google Ads." },
  slow: { title: "That took too long", body: "I didn't get an answer in time. Ask again, or try a shorter question." },
  busy: { title: "Lots of questions right now", body: "I'm answering a lot of people at once. Give me a moment, then ask again." },
  failed: { title: "I couldn't answer that", body: "Something went wrong on my side. Ask again; nothing in your account has changed." },
};

const STARTERS = ["Which campaign is bleeding money?", "Which keywords or ad are wasting money?"];

export function DigibotChat({ context, onGo }: { context: { k: string; v: string }[]; onGo: (id: string) => void }) {
  const film = useContext(FilmMode);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: film || window.matchMedia(REDUCE).matches ? "auto" : "smooth" });
  }, [msgs, film]);

  const ctx = (k: string) => context.find((c) => c.k === k)?.v ?? "";
  const accountName = ctx("Account").split(" · ")[0];

  // Filming: the film's timeline types the question and steps the thinking, so every frame is on
  // the film's clock (real-time timers would race ahead of a frame-by-frame recording).
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ type: string; text?: string; i?: number }>).detail;
      if (d.type === "reset") {
        setMsgs([]);
        setQ("");
        setBusy(false);
      } else if (d.type === "type") setQ(d.text ?? "");
      else if (d.type === "ask") {
        const uid = ++seq.current;
        const bid = ++seq.current;
        const labels = STEP_LABELS;
        setQ("");
        setBusy(true);
        setMsgs((m) => [...m, { id: uid, role: "user", text: d.text }, { id: bid, role: "bot", steps: labels.map((label) => ({ label, done: false })) }]);
      } else if (d.type === "step")
        setMsgs((m) => m.map((x) => (x.role === "bot" && x.steps && !x.final ? { ...x, steps: x.steps.map((s, j) => (j <= (d.i ?? 0) ? { ...s, done: true } : s)) } : x)));
      else if (d.type === "answer") {
        setMsgs((m) => m.map((x) => (x.role === "bot" && x.steps && !x.final ? { ...x, final: true, text: d.text } : x)));
        setBusy(false);
      }
    };
    window.addEventListener("dv:film-chat", on);
    return () => window.removeEventListener("dv:film-chat", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountName, context]);

  const ask = (text: string) => {
    const question = text.trim().slice(0, MAX_Q);
    if (!question || busy) return;
    setQ("");
    // offline: say so at once, keep the question to send again
    if (!navigator.onLine) {
      const uid = ++seq.current;
      setMsgs((m) => [...m, { id: uid, role: "user", text: question }, { id: ++seq.current, role: "bot", final: true, error: "offline", question }]);
      return;
    }
    setBusy(true);
    const uid = ++seq.current;
    const bid = ++seq.current;
    setMsgs((m) => [
      ...m,
      { id: uid, role: "user", text: question },
      { id: bid, role: "bot", steps: STEP_LABELS.map((label) => ({ label, done: false })) },
    ]);
    STEP_LABELS.forEach((_, i) =>
      timers.current.push(
        window.setTimeout(
          () => setMsgs((m) => m.map((x) => (x.id === bid ? { ...x, steps: x.steps!.map((s, j) => (j <= i ? { ...s, done: true } : s)) } : x))),
          STEP_AT[i],
        ),
      ),
    );

    const finish = (patch: Partial<Msg>) => {
      setMsgs((m) => m.map((x) => (x.id === bid ? { ...x, final: true, ...patch } : x)));
      setBusy(false);
    };

    // development only: localStorage "dm-fail" = "chat:429" and so on shows Digibot's error replies
    const fail = devFailure("assistant/chat");
    if (fail) {
      finish({ error: errorKind(fail), question });
      return;
    }

    askAgent(question).then(
      (reply) => finish({ reply }),
      (kind: ErrorKind) => finish({ error: kind, question }),
    );
  };

  return (
    <>
      <div ref={log} role="log" aria-live="polite" className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-6">
        <div className="flex items-end gap-2">
          <DigibotArt className="size-8 shrink-0" />
          <div className="max-w-[300px] rounded-[16px] rounded-bl-[4px] bg-[rgb(243_229_174/0.22)] px-4 py-3 shadow-[inset_0_0_0_1px_rgb(208_174_62/0.14)]">
            <p className="text-[14px] leading-[22px]">Hey! I&apos;m Digibot. Ask me anything about this account.</p>
          </div>
        </div>

        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2 pl-10">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className="dv-chip dv-press h-9 rounded-full px-3 text-[13px] font-medium text-ink transition-colors hover:border-indigo! hover:bg-indigo! hover:text-raised! hover:[text-shadow:0_0_0.6px_currentColor] focus-visible:bg-indigo! focus-visible:text-raised!">
                {s}
              </button>
            ))}
          </div>
        )}

        {msgs.map((m) => {
          if (m.role === "user")
            return (
              <div key={m.id} className="dv-msg-in ml-auto max-w-[300px] rounded-[16px] rounded-br-[4px] bg-indigo px-4 py-3 text-[14px] leading-[22px] text-raised">
                {m.text}
              </div>
            );
          if (m.error) return <ChatError key={m.id} kind={m.error} onRetry={() => ask(m.question ?? "")} />;
          const k = m.steps!.filter((s) => s.done).length;
          const status = k > 0 ? m.steps![k - 1].label : "";
          const next = m.id === msgs[msgs.length - 1].id ? (m.reply?.suggested_questions ?? []) : [];
          return (
            <Fragment key={m.id}>
            <div className="dv-msg-in flex items-end gap-2">
              <DigibotArt className={`size-8 shrink-0 ${m.final ? "dv-bot-cheer" : ""}`} />
              {m.final ? (
                <div className="dv-msg-in max-w-[320px] rounded-[16px] rounded-bl-[4px] bg-[rgb(243_229_174/0.22)] px-4 py-3 shadow-[inset_0_0_0_1px_rgb(208_174_62/0.14)]">
                  {m.reply ? (
                    <>
                      <ReplyList title="What I found" items={m.reply.analysis} />
                      <ReplyList title="What to do" items={m.reply.recommendations} />
                    </>
                  ) : (
                    <p className="text-[14px] leading-[22px]">{m.text}</p>
                  )}
                  <button type="button" onClick={() => onGo("recommendations")} className="dv-btn-tonal dv-press mt-3 h-9 rounded-[10px] px-3 text-[13px] font-medium">
                    See recommendations
                  </button>
                </div>
              ) : (
                /* thinking: no bubble, just the dots and what Digibot is doing right now */
                <div className="flex min-h-8 items-center gap-3 pb-1" aria-label="Digibot is thinking">
                  <span className="dv-dots" aria-hidden="true"><i /><i /><i /></span>
                  {status && (
                    <span key={status} className="dv-msg-in dv-status text-[13px] font-medium leading-5">
                      {status}…
                    </span>
                  )}
                </div>
              )}
            </div>
            {next.length > 0 && (
              <div className="flex flex-wrap gap-2 pl-10">
                {next.map((s) => (
                  <button key={s} type="button" onClick={() => ask(s)} className="dv-chip dv-press min-h-9 rounded-[18px] px-3 py-2 text-left text-[13px] font-medium leading-5 text-ink transition-colors hover:border-indigo! hover:bg-indigo! hover:text-raised! hover:[text-shadow:0_0_0.6px_currentColor] focus-visible:bg-indigo! focus-visible:text-raised!">
                    {s}
                  </button>
                ))}
              </div>
            )}
            </Fragment>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
        className="dv-rule border-t p-4"
      >
        <label htmlFor="assistant-q" className="sr-only">Ask a question</label>
        {q.length >= MAX_Q - 100 && (
          <p id="assistant-q-count" aria-live="polite" className={`mb-2 text-[13px] leading-5 tabular-nums ${q.length >= MAX_Q ? "text-gold-text" : "dv-t-2"}`}>
            {q.length >= MAX_Q ? "That's the limit for one question: " : ""}
            {q.length} / {MAX_Q} characters
          </p>
        )}
        <div className="flex items-center gap-2">
          <input
            id="assistant-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={MAX_Q}
            aria-describedby={q.length >= MAX_Q - 100 ? "assistant-q-count" : undefined}
            autoComplete="off"
            className="dv-control h-11 min-w-0 flex-1 rounded-[14px] bg-raised px-4 text-[14px] outline-none"
            placeholder="Ask Digibot a question"
          />
          <button
            type="submit"
            disabled={!q.trim() || busy}
            aria-label="Send"
            className="dv-press grid size-11 shrink-0 place-items-center rounded-[14px] bg-indigo text-raised shadow-btn transition-opacity disabled:opacity-40"
          >
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </button>
        </div>
      </form>
    </>
  );
}

/** one titled list inside Digibot's answer */
function ReplyList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-3 first:mt-0">
      <p className="text-[14px] font-semibold leading-[22px]">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-[14px] leading-[22px]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Digibot's reply when it can't answer: the mascot says what went wrong, and the one way on */
function ChatError({ kind, onRetry }: { kind: ErrorKind; onRetry: () => void }) {
  const copy = CHAT_ERROR[kind];
  return (
    <div role="alert" className="dv-msg-in flex items-end gap-2">
      <DigibotArt className="size-8 shrink-0" />
      <div className="max-w-[320px] rounded-[16px] rounded-bl-[4px] bg-[var(--dv-subtle)] px-4 py-4 shadow-[inset_0_0_0_1px_var(--dv-line)]">
        <DigibotOops kind={kind} className="h-auto w-24" />
        <p className="mt-2 text-[14px] font-semibold leading-[22px]">{copy.title}</p>
        <p className="mt-1 text-[14px] leading-[22px] dv-t-2">{copy.body}</p>
        <div className="mt-3">
          {kind === "session" ? (
            <button type="button" onClick={signOut} className={STATE_BTN}>
              Sign in again
            </button>
          ) : kind === "denied" ? (
            <Link href="/dashboard/help" className={STATE_BTN}>
              Get help
            </Link>
          ) : (
            <RetryButton onRetry={onRetry} wait={kind === "busy" ? BUSY_WAIT : 0} label={kind === "offline" ? "Send again" : "Ask again"} />
          )}
        </div>
      </div>
    </div>
  );
}