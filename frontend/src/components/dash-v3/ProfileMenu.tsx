"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { signOut, useSessionEmail, EMAIL_KEY, TOKEN_KEY } from "@/lib/session";
import { accountApi, LAST_SYNC_KEY } from "@/lib/account-api";
import { DigibotOops } from "@/components/DigibotOops";
import { errorKind, useOnline } from "./ErrorState";

/**
 * The avatar at the top right and its dropdown (spec DB-04 to DB-06): who is signed in, then
 * Profile & Settings (one sheet, so one item), Help; the account's own actions (Sync data, Disconnect); and Log out and
 * Delete account. Same pull-down popover as the account picker (.dv-pop).
 * Sync stays in the menu while it runs, so its progress and result are seen where it was asked
 * for. Disconnect and Delete each ask first, in a dialog that says plainly what happens and that
 * nothing changes in the Google Ads account.
 */
export function ProfileMenu({
  onSettings,
  account,
}: {
  onSettings: () => void;
  /** the connected ad account, as the account picker shows it */
  account: { name: string; platform: string; customerId: string | null };
}) {
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"disconnect" | "delete" | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const email = useSessionEmail();
  const initial = (email?.[0] ?? "?").toUpperCase();

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    wrap.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  // arrow keys move through the items, as in any menu
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(wrap.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Your profile"
        className="dv-press grid size-11 place-items-center rounded-full hover:bg-ink/[0.05]"
      >
        <span aria-hidden="true" className="dv-mark grid size-8 place-items-center rounded-full text-caption font-semibold">{initial}</span>
      </button>

      <div role="menu" aria-label="Profile" data-open={open} inert={!open} onKeyDown={onKeyDown} className="dv-float dv-pop absolute right-0 top-full z-10 mt-2 w-72 rounded-[16px] p-1.5">
        <div className="px-3 pb-3 pt-2">
          <p className="truncate text-small font-semibold">{email ?? "Signed in"}</p>
          <p className="dv-d">Signed in to DigitalMantra</p>
        </div>
        <div className="dv-rule border-t py-1.5">
          {/* one item: Profile and Settings are one sheet */}
          <Item icon="settings" onClick={pick(onSettings)}>Profile &amp; Settings</Item>
          <Item icon="help" href="/dashboard/help">Help</Item>
        </div>
        <div className="dv-rule border-t py-1.5">
          <p className="px-3 pb-1 pt-1.5 dv-d">
            {account.platform} · {account.name}
          </p>
          <SyncItem />
          <Item icon="unlink" onClick={pick(() => setDialog("disconnect"))}>Disconnect {account.platform}</Item>
        </div>
        <div className="dv-rule border-t pt-1.5">
          <Item icon="logout" onClick={pick(signOut)}>Log out</Item>
          <Item icon="trash" onClick={pick(() => setDialog("delete"))}>Delete account</Item>
        </div>
      </div>

      <DisconnectDialog open={dialog === "disconnect"} onClose={() => setDialog(null)} account={account} />
      <DeleteDialog open={dialog === "delete"} onClose={() => setDialog(null)} email={email} />
    </div>
  );
}

/* ---------------- Sync data: runs in place, says when it last ran ---------------- */

const lastSync = {
  subscribe: (cb: () => void) => {
    window.addEventListener("storage", cb);
    window.addEventListener("dm:synced", cb);
    return () => {
      window.removeEventListener("storage", cb);
      window.removeEventListener("dm:synced", cb);
    };
  },
  get: () => localStorage.getItem(LAST_SYNC_KEY),
};

function ago(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function SyncItem() {
  const last = useSyncExternalStore(lastSync.subscribe, lastSync.get, () => null);
  const isOnline = useOnline();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const [failNote, setFailNote] = useState("");

  const sync = async () => {
    if (state === "busy") return;
    setState("busy");
    try {
      const r = await accountApi.sync();
      localStorage.setItem(LAST_SYNC_KEY, r.synced_at);
      window.dispatchEvent(new Event("dm:synced"));
      setState("idle");
    } catch (e) {
      const k = errorKind(e, navigator.onLine);
      setFailNote(
        k === "offline" ? "You're offline. Try again once connected." : k === "busy" ? "A sync is already running. Try again in a minute." : k === "session" ? "Your session has ended. Sign in again." : "Didn't sync this time. Try again.",
      );
      setState("failed");
    }
  };

  const sub = state === "busy" ? "Getting the latest from Google Ads…" : state === "failed" ? failNote : !isOnline ? "Needs a connection" : last ? `Last synced ${ago(last)}` : "Get the latest data now";

  return (
    <button
      role="menuitem"
      type="button"
      onClick={sync}
      disabled={!isOnline && state !== "busy"}
      aria-busy={state === "busy"}
      className="flex min-h-14 w-full items-center gap-3 rounded-[12px] px-3 py-2 text-left outline-none transition-colors hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05] disabled:cursor-default disabled:hover:bg-transparent"
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`size-[18px] shrink-0 dv-t-2 ${state === "busy" ? "dv-sync-spin" : ""}`}>
        <path d={ICONS.sync} />
      </svg>
      <span className="min-w-0 flex-1">
        <span className="block text-small font-medium">{state === "busy" ? "Syncing…" : state === "failed" ? "Sync again" : "Sync data"}</span>
        <span aria-live="polite" className={`block text-[12px] leading-4 ${state === "failed" ? "text-gold-text" : "dv-t-2"}`}>
          {sub}
        </span>
      </span>
    </button>
  );
}

/* ---------------- Confirm dialogs ---------------- */

/**
 * A native modal <dialog>: focus stays inside, Esc closes it, the page behind is inert.
 * It rises into place (no fade). Closing is refused while the action runs.
 */
function Dialog({ open, onClose, busy, labelledBy, children }: { open: boolean; onClose: () => void; busy: boolean; labelledBy: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => e.target === ref.current && !busy && onClose()}
      className="dv-dialog dv-surface m-auto w-[min(440px,calc(100vw-32px))] rounded-[20px] p-0 text-ink"
    >
      <div className="p-6 sm:p-8">{children}</div>
    </dialog>
  );
}

const DLG_PRIMARY = "dv-press flex h-11 items-center justify-center gap-2 rounded-[12px] bg-indigo px-5 text-[14px] font-medium text-raised shadow-btn disabled:opacity-60";
const DLG_SECONDARY = "dv-press flex h-11 items-center justify-center rounded-[12px] px-5 text-[14px] font-medium hover:bg-ink/[0.05]";

function DialogError({ error, what }: { error: unknown; what: string }) {
  if (!error) return null;
  const k = errorKind(error, typeof navigator === "undefined" ? true : navigator.onLine);
  const text =
    k === "offline" ? "You're offline. Nothing was changed; try again once connected." : k === "session" ? "Your session has ended. Sign in again, then try once more." : `Couldn't ${what} this time. Nothing was changed; try again in a moment.`;
  return (
    <p role="alert" className="mt-4 rounded-[12px] bg-butter/60 px-4 py-3 text-small text-gold-text">
      {text}
    </p>
  );
}

function Spinner() {
  return <span aria-hidden="true" className="dv-sync-spin size-4 rounded-full border-2 border-raised/30 border-t-raised" />;
}

function DisconnectDialog({ open, onClose, account }: { open: boolean; onClose: () => void; account: { name: string; platform: string; customerId: string | null } }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await accountApi.disconnect(account.customerId ?? "");
      // signed in, no ad account: the connect step picks up from here
      window.location.replace("/signup?step=connect&disconnected=1");
    } catch (e) {
      setError(e ?? true);
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => (setError(null), onClose())} busy={busy} labelledBy={`${id}-t`}>
      <DigibotOops kind="session" className="mx-auto h-auto w-24" />
      <h2 id={`${id}-t`} className="mt-4 text-center text-[18px] font-semibold leading-6 tracking-[-0.01em]">
        Disconnect {account.name}?
      </h2>
      <p className="mt-2 text-center text-[14px] leading-6 dv-t-2">
        DigitalMantra stops syncing this {account.platform} account, and the agents stop checking it. Nothing changes in your {account.platform} account. You can connect it again any time.
      </p>
      {account.customerId && <p className="mt-3 text-center text-small tabular-nums dv-t-2">Customer ID {account.customerId}</p>}
      <DialogError error={error} what="disconnect" />
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
        <button type="button" onClick={onClose} disabled={busy} className={DLG_SECONDARY}>
          Keep connected
        </button>
        <button type="button" onClick={confirm} disabled={busy} className={DLG_PRIMARY}>
          {busy && <Spinner />}
          {busy ? "Disconnecting…" : `Disconnect ${account.platform}`}
        </button>
      </div>
    </Dialog>
  );
}

function DeleteDialog({ open, onClose, email }: { open: boolean; onClose: () => void; email: string | null }) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const ok = typed.trim().toLowerCase() === "delete";

  const close = () => {
    setTyped("");
    setError(null);
    onClose();
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      await accountApi.remove();
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(EMAIL_KEY);
      localStorage.removeItem(LAST_SYNC_KEY);
      window.location.replace("/signup?deleted=1");
    } catch (err) {
      setError(err ?? true);
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={close} busy={busy} labelledBy={`${id}-t`}>
      <DigibotOops kind="failed" className="mx-auto h-auto w-24" />
      <h2 id={`${id}-t`} className="mt-4 text-center text-[18px] font-semibold leading-6 tracking-[-0.01em]">
        Delete your DigitalMantra account?
      </h2>
      <p className="mt-2 text-center text-[14px] leading-6 dv-t-2">
        This deletes {email ? <span className="font-medium text-ink">{email}</span> : "your account"} from DigitalMantra and signs you out on this device. Your ad accounts are disconnected. Nothing changes in your Google Ads account. This can&apos;t be undone.
      </p>
      <form onSubmit={confirm} className="mt-6 flex flex-col gap-2">
        <label htmlFor={`${id}-c`} className="text-small font-medium">
          Type <span className="font-semibold">delete</span> to confirm
        </label>
        <input id={`${id}-c`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} disabled={busy} className="dv-control h-11 rounded-[12px] bg-raised px-4 text-[14px] outline-none" />
        <DialogError error={error} what="delete your account" />
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <button type="button" onClick={close} disabled={busy} className={DLG_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={!ok || busy} className={DLG_PRIMARY}>
            {busy && <Spinner />}
            {busy ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

const ICONS: Record<string, string> = {
  profile: "M10 10a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3.5 17c.6-3 3-4.5 6.5-4.5s5.9 1.5 6.5 4.5",
  settings:
    "M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM16 10a6 6 0 0 0-.1-1l1.6-1.2-1.5-2.6-1.9.7a6 6 0 0 0-1.7-1L12 3h-3l-.4 1.9a6 6 0 0 0-1.7 1L5 5.2 3.5 7.8 5.1 9a6 6 0 0 0 0 2l-1.6 1.2L5 14.8l1.9-.7a6 6 0 0 0 1.7 1L9 17h3l.4-1.9a6 6 0 0 0 1.7-1l1.9.7 1.5-2.6-1.6-1.2c.1-.3.1-.7.1-1z",
  help: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8 8a2 2 0 1 1 3 1.7c-.7.4-1 .8-1 1.5M10 14h.01",
  sync: "M16 10a6 6 0 0 1-10.4 4.1M4 10a6 6 0 0 1 10.4-4.1M14.5 3v3h-3M5.5 17v-3h3",
  unlink: "M8.5 11.5l3-3M7 9.5l-1.5 1.5a2.8 2.8 0 0 0 4 4l1.5-1.5M13 10.5l1.5-1.5a2.8 2.8 0 0 0-4-4L9 6.5M3.5 3.5l2 2M16.5 16.5l-2-2",
  logout: "M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M12 7l3 3-3 3M15 10H8",
  trash: "M4 6h12M8 6V4.5h4V6M5.5 6l.8 10h7.4l.8-10M8.5 9v4.5M11.5 9v4.5",
};

function Item({ icon, children, onClick, href }: { icon: string; children: ReactNode; onClick?: () => void; href?: string }) {
  const cls = "flex h-11 w-full items-center gap-3 rounded-[12px] px-3 text-left text-small font-medium outline-none transition-colors hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05]";
  const inner = (
    <>
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[18px] shrink-0 dv-t-2">
        <path d={ICONS[icon]} />
      </svg>
      {children}
    </>
  );
  return href ? (
    <Link role="menuitem" href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button role="menuitem" type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}
