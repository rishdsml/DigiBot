"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StateCard } from "./ErrorState";
import type { Category } from "./Recommendations";

/**
 * Notification centre (after the Windows one): a bell in the nav opens a panel of general notices,
 * with Clear all and a link to notification settings. On entering the dashboard the newest one pops
 * up under the nav, then folds itself into the bell. Read and cleared are kept in memory only, so
 * all the notices are back every time the dashboard is opened or reloaded.
 */
type Note = { id: "insights" | "whatsapp" | "digibot"; label: string; badge: string; title: string; body: string };

const NOTES: Note[] = [
  { id: "insights", label: "Insights", badge: "bg-butter text-gold-text", title: "Your latest insights are ready", body: "Your account has been read. See what's working and what needs attention." },
  { id: "whatsapp", label: "Setup", badge: "bg-indigo/10 text-indigo", title: "Connect your WhatsApp number", body: "Get important alerts about your ads on WhatsApp." },
  { id: "digibot", label: "Digibot", badge: "bg-surface text-ink", title: "Ask Digibot", body: "Have a question about your campaigns? Digibot can help." },
];

export function Notifications({ onOpenRec, onSettings, film = false }: { onOpenRec: (c: Category) => void; onSettings: () => void; film?: boolean }) {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<Note | null>(null);
  const [folding, setFolding] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const [cleared, setCleared] = useState(false);
  const [read, setRead] = useState(false);
  const notes = cleared ? [] : NOTES;
  const unread = read ? 0 : notes.length;

  // Opening the centre marks everything in it as seen (the dot on the bell goes)
  useEffect(() => {
    if (open) setRead(true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      bell.current?.focus();
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  // The entry pop-up: once a session, the newest unseen item, then it folds into the bell
  const fold = useCallback(() => {
    setFolding(true);
    window.setTimeout(() => {
      setToast(null);
      setFolding(false);
    }, 460);
  }, []);
  useEffect(() => {
    if (film) return;
    const show = window.setTimeout(() => setToast(NOTES[0]), 900); // after the page has settled
    return () => window.clearTimeout(show);
  }, [film]);
  const hold = useRef(false);
  useEffect(() => {
    if (!toast || folding) return;
    const t = window.setTimeout(() => !hold.current && fold(), 5200);
    return () => window.clearTimeout(t);
  }, [toast, folding, fold]);

  const go = (id: Note["id"]) => {
    setOpen(false);
    if (toast) fold();
    if (id === "insights") onOpenRec("ZERO_CONVERSION_SPEND" as Category);
    else if (id === "whatsapp") onSettings();
    else document.querySelector<HTMLButtonElement>('[aria-label="Open Digibot, your AI assistant"]')?.click();
  };

  return (
    // on phones the panel hangs from the whole nav (not the bell), so it never runs off the left edge
    <div ref={wrap} className="sm:relative">
      <button
        ref={bell}
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (toast) fold();
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className="dv-press relative grid size-11 place-items-center rounded-[12px] dv-t-2 hover:bg-ink/[0.05] hover:text-ink"
      >
        <BellIcon />
        {unread > 0 && (
          <span aria-hidden="true" className="absolute right-2 top-2 grid min-w-4 place-items-center rounded-full bg-[var(--color-indigo)] px-1 text-[10px] font-semibold leading-4 text-white">
            {unread}
          </span>
        )}
      </button>

      {/* the centre */}
      <div
        role="dialog"
        aria-label="Notifications"
        data-open={open}
        inert={!open}
        className="dv-float dv-pop absolute right-0 top-full z-10 mt-2 flex max-h-[min(560px,calc(100dvh-120px))] w-[min(380px,calc(100vw-32px))] flex-col rounded-[20px]"
      >
        <div className="flex items-center gap-2 px-5 pb-3 pt-4">
          <h2 className="flex-1 text-[16px] font-semibold leading-6">Notifications</h2>
          <button
            type="button"
            disabled={!notes.length}
            onClick={() => setCleared(true)}
            className="dv-chip dv-press rounded-full px-3 py-1 text-[13px] leading-5 disabled:opacity-50"
          >
            Clear all
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onSettings();
          }}
          className="mx-5 self-start text-[13px] font-medium leading-5 text-[var(--color-indigo)] underline underline-offset-4"
        >
          Notification settings
        </button>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
          {notes.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {notes.map((n) => (
                <li key={n.id}>
                  <NoteCard note={n} onOpen={() => go(n.id)} />
                </li>
              ))}
            </ul>
          ) : (
            <StateCard kind="clear" size="sm" className="py-8" title="You're all caught up" body="New notifications show up here." />
          )}
        </div>
      </div>

      {/* the entry pop-up: drops in under the nav, then folds up into the bell */}
      {toast && (
        <div
          data-fold={folding}
          onMouseEnter={() => (hold.current = true)}
          onMouseLeave={() => {
            hold.current = false;
            fold();
          }}
          className="dv-toast dv-float absolute right-0 top-full z-20 mt-2 w-[min(380px,calc(100vw-32px))] rounded-[20px] p-2"
          role="status"
        >
          <div className="flex items-center gap-2 px-3 pb-1 pt-2">
            <span aria-hidden="true" className="dv-mark grid size-5 place-items-center rounded-[6px] text-[10px]">AI</span>
            <p className="flex-1 text-[13px] font-semibold leading-5">New notification</p>
            <button type="button" onClick={fold} aria-label="Dismiss" className="grid size-8 place-items-center rounded-[10px] dv-t-2 hover:bg-ink/[0.05]">
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
          <NoteCard note={toast} onOpen={() => go(toast.id)} />
        </div>
      )}
    </div>
  );
}

function NoteCard({ note, onOpen }: { note: Note; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="block w-full rounded-[14px] p-3 text-left transition-colors hover:bg-ink/[0.04] focus-visible:bg-ink/[0.04]">
      <span className={`${note.badge} inline-block rounded-full px-2 py-0.5 text-[12px] font-medium leading-4`}>{note.label}</span>
      <span className="mt-2 block text-small font-semibold">{note.title}</span>
      <span className="mt-1 line-clamp-2 block dv-d">{note.body}</span>
    </button>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8a5 5 0 0 1 10 0c0 4 1.5 5.5 1.5 5.5h-13S5 12 5 8zM8.5 16.5a1.6 1.6 0 0 0 3 0" />
    </svg>
  );
}