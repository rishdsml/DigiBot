"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DigibotArt } from "@/components/dash-v3/Digibot";
import { GoogleMark } from "@/components/onboarding/AuthStep";
import { formatCustomerId } from "@/lib/account-api";
import { DASHBOARD_URL, EMAIL_KEY, TOKEN_KEY, VIA_KEY } from "@/lib/session";
import { LEGAL_LINKS } from "@/lib/site";
import { api, ApiError, type PlatformName, type SignUpResponse } from "@/lib/signup-api";

const DEFAULT_EMAIL = "devendra@digitalmantra.in";
const STEPS = ["Sign in", "Platform", "Account", "Connected"];
const SYNC_ROWS = [
  "Opening your ad account",
  "Pulling campaign data",
  "Studying your ads",
  "Tallying spend and conversions",
  "Building your dashboard",
];
const SECONDS_PER_ROW = 4; // the sync takes 20–30 seconds; the last row waits for the real answer

const PLATFORMS: { id: PlatformName; name: string; line: string; logo: string; accent: string; tint: string; idLabel: string; title: string }[] = [
  // logos: his /logos files trimmed to the mark on a clear ground (/logos/*-mark.png), so each fills its tile.
  // accent/tint are kept for reference but no longer paint the page: every platform uses the brand indigo.
  { id: "google", name: "Google Ads", line: "Search, YouTube and Display", logo: "/logos/google-ads-mark.png", accent: "#1667d0", tint: "#e8f1fd", idLabel: "Customer ID", title: "Your Google Ads account." },
  { id: "meta", name: "Meta Ads", line: "Facebook and Instagram", logo: "/logos/meta-mark.png", accent: "#0a5bd3", tint: "#e7effc", idLabel: "Ad account ID", title: "Your Meta ad account." },
  { id: "chatgpt", name: "ChatGPT Ads", line: "Ads inside ChatGPT", logo: "/logos/chatgpt-mark.png", accent: "#23242e", tint: "#eff1f3", idLabel: "Ad account ID", title: "Your ChatGPT Ads account." },
];

const COPY = [
  ["Your ads kept running. See what they did.", "Spend, conversions and what to fix next, in one place."],
  ["One home for every rupee you spend.", "Choose the platform you want to look at today."],
  ["Good to see you again.", "Check the account, then pull in the latest numbers."],
  ["Reading your account.", "Campaigns first, then ads, then what deserves your attention."],
];

type SyncState = "loading" | "done" | "error";

const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "We couldn't reach DigitalMantra. Please try again.");

/** Link arrow, drawn on the text's centre line so it sits level with its word: "Home" / "Back", and turned round for "Connect". */
function ArrowLeft({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={`size-4 shrink-0 ${className}`}>
      <path d="M13 8H3m0 0 4.5-4.5M3 8l4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SignUp() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState(DEFAULT_EMAIL); // filled in like a saved email
  const [savedEmail, setSavedEmail] = useState(DEFAULT_EMAIL); // tinted yellow while the field still holds it
  const [via, setVia] = useState<"google" | "email">("email");
  const [platformId, setPlatformId] = useState<PlatformName>("google");
  const [account, setAccount] = useState<SignUpResponse | null>(null);
  const [busy, setBusy] = useState<PlatformName | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("loading");
  const [elapsed, setElapsed] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  const platform = PLATFORMS.find((p) => p.id === platformId)!;
  const shownEmail = email.trim() || DEFAULT_EMAIL;
  const syncing = step === 3 && syncState === "loading";
  const done = step === 3 && syncState === "done";

  // show the email used last time on this browser, if there is one
  useEffect(() => {
    const saved = localStorage.getItem(EMAIL_KEY);
    if (!saved) return;
    setEmail(saved);
    setSavedEmail(saved);
  }, []);

  // the dashboard's "connect an account" link comes back here with ?step=connect
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("step") !== "connect") return;
    setStep(1);
  }, []);

  useEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step, syncState]);

  useEffect(() => {
    if (!syncing) return;
    const timer = setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [syncing]);

  const save = (data: SignUpResponse, how: "google" | "email") => {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(EMAIL_KEY, data.email);
    localStorage.setItem(VIA_KEY, how);
    setAccount(data);
  };

  const continueWithEmail = (e: FormEvent) => {
    e.preventDefault(); // the browser has already checked the address
    setVia("email");
    setError(null);
    setStep(1);
  };

  const continueWithGoogle = () => {
    setEmail(DEFAULT_EMAIL);
    setVia("google");
    setError(null);
    setStep(1);
  };

  const pick = async (id: PlatformName) => {
    setPlatformId(id);
    setBusy(id);
    setError(null);
    try {
      save(await api.signUp({ email, platform: id }), via);
      localStorage.setItem("dm-platform", id);
      setStep(2);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(null);
    }
  };

  const sync = async () => {
    if (!account) return;
    setElapsed(0);
    setError(null);
    setSyncState("loading");
    setStep(3);
    try {
      await api.sync(account.token);
      save(await api.signUp({ email, platform: platformId }), via); // counts as they are after the sync
      setSyncState("done");
    } catch (e) {
      setError(messageOf(e));
      setSyncState("error");
    }
  };

  const back = () => {
    setError(null);
    setStep((n) => n - 1);
  };

  const row = Math.min(SYNC_ROWS.length - 1, Math.floor(elapsed / SECONDS_PER_ROW));
  const id = account ? (platformId === "google" ? formatCustomerId(String(account.customer_id)) ?? account.customer_id : account.customer_id) : "";
  const [headline, sub] = COPY[step];

  // the finished screen plays like a chat: Digibot thinks for a moment (typing dots), then says what it found
  const [said, setSaid] = useState(false);
  useEffect(() => {
    if (!done) {
      setSaid(false);
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setSaid(true), still ? 0 : 1600);
    return () => window.clearTimeout(id);
  }, [done]);

  const title = (text: ReactNode) => (
    // panel headings sit at the h2 scale's floor (32px): the full 48px h2 wrapped and crowded the 560px panel
    <h2 ref={heading} tabIndex={-1} className="text-h2 text-[32px] leading-[1.15] outline-none">
      {text}
    </h2>
  );

  // the finished screen takes the whole page: logo in the corner, Digibot saying what it found
  if (done) {
    return (
      <div className="flex min-h-svh bg-bg p-6">
        {/* a quieter ground than the sign-up card's: the same butter and sky, at about half strength, over the cool surface */}
        <main className="flex flex-1 flex-col gap-8 rounded-frame bg-[radial-gradient(80%_70%_at_0%_0%,rgb(243_229_174/0.45),transparent_65%),radial-gradient(80%_80%_at_100%_100%,rgb(185_207_240/0.5),transparent_70%),linear-gradient(160deg,#f4f2ea,#e9edf4)] p-8 sm:p-12">
          <Link href="/" aria-label="DigitalMantra, back to home" className="self-start">
            <Image src="/digitalmantra-logo.webp" alt="DigitalMantra" width={968} height={258} priority className="h-16 w-auto" />
          </Link>
          {/* one centred 560px column: heading, then Digibot's message as a card, then the button */}
          <div className="mx-auto flex w-full max-w-onb flex-1 flex-col items-center justify-center py-8 text-center">
            <h1 ref={heading} tabIndex={-1} className="text-h2 outline-none">
              Your account is connected
            </h1>
            <p className="mt-4 text-lede text-ink-muted">Your data is in. Here&apos;s what Digibot found.</p>
            {/* Digibot's message: its avatar and name at the head of the card, the counts in the brand indigo */}
            <div className="brief-in mt-10 w-full rounded-xl bg-raised p-6 text-left shadow-ui">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#eef3fb_0%,#d6e3f6_50%,#b9cff0_100%)] shadow-[0_0_0_1px_rgb(55_59_139/0.14)]">
                  <DigibotArt className="size-7" />
                </span>
                <span className="text-small font-semibold">Digibot</span>
              </div>
              <div aria-live="polite" className="mt-4">
                {said ? (
                  <p className="text-body text-ink [&_strong]:font-semibold [&_strong]:text-indigo">
                      Hi, I&apos;m Digibot. I found <strong>{account?.total_campaigns} campaigns</strong> running and <strong>{account?.total_ads} live ads</strong>, ready
                      for a closer look. I&apos;m keeping an eye on your spend and conversions, so you know what&apos;s working. Your insights are waiting.
                  </p>
                ) : (
                  /* thinking: the landing's typing dots in a small bubble, on the message's first line */
                  <span role="status" aria-label="Digibot is typing" className="inline-flex h-6 items-center rounded-full bg-surface px-3">
                    <span className="typing-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  </span>
                )}
              </div>
            </div>
            <button type="button" onClick={() => router.push(DASHBOARD_URL)} className="btn btn-primary btn-lg mt-8 w-full sm:w-auto sm:min-w-60">
              Go to dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="grid min-h-svh gap-6 bg-bg p-6 lg:grid-cols-2 lg:items-start">
      {/* desktop: the left card is always one screen tall (less the 24px frame) and stays in place, whatever the step */}
      <aside className="dcard-lead flex flex-col justify-between gap-12 rounded-frame p-8 sm:p-12 lg:sticky lg:top-6 lg:h-[calc(100svh-48px)]">
        <Link href="/" aria-label="DigitalMantra, back to home" className="self-start">
          <Image src="/digitalmantra-logo.webp" alt="DigitalMantra" width={968} height={258} priority className="h-16 w-auto" />
        </Link>
        <div>
          <h1 className="text-h1">{headline}</h1>
          <p className="mt-4 max-w-md text-lede text-ink-muted">{sub}</p>
        </div>
        <div aria-hidden="true" />
      </aside>

      {/* centred against the left card at the tallest step's height (sign-in: bar + panel, about 600px), then held there:
          centring each step on its own height made the progress bar jump as the panel changed */}
      <main className="flex flex-col items-center justify-start gap-6 lg:pt-[max(0px,calc((100svh-48px-600px)/2))]">
        <ol aria-label="Setup progress" className="grid w-full max-w-onb grid-cols-4 gap-2">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined}>
              <span className={`block h-1 rounded-full ${i <= step ? "bg-indigo" : "bg-ink/10"}`} />
              <span className="mt-2 block text-caption font-medium text-ink-muted">{label}</span>
            </li>
          ))}
        </ol>

        {/* shadow-ui: the landing's indigo-tinted card shadow (the panel's own default is a grey one) */}
        <section key={step} className="onb-panel w-full max-w-onb shadow-ui">
          {step < 3 &&
            (step === 0 ? (
              <Link href="/" className="mb-6 inline-flex items-center gap-2 self-start text-small font-medium text-indigo">
                <ArrowLeft />
                Home
              </Link>
            ) : (
              <button type="button" onClick={back} disabled={busy !== null} className="mb-6 inline-flex items-center gap-2 text-small font-medium text-indigo">
                <ArrowLeft />
                Back
              </button>
            ))}

          {step === 0 && (
            <div className="flex flex-col">
              {title("Welcome back.")}
              <p className="mt-2 text-body text-ink-muted">Pick up where your campaigns left off.</p>
              <button type="button" onClick={continueWithGoogle} className="btn btn-google btn-lg mt-8 w-full shadow-[inset_0_0_0_1px_var(--color-line),0_1px_2px_rgb(43_46_112/0.06)]">
                <GoogleMark />
                Continue with Google
              </button>
              {/* divider: hairlines either side, 24px above and below */}
              <p className="my-6 flex items-center gap-4 text-small text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or use your email</p>
              <form onSubmit={continueWithEmail} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label htmlFor="signup-email" className="text-small font-medium">
                    Work email
                  </label>
                  <input id="signup-email" type="email" autoComplete="email" className={`field h-14 ${email === savedEmail ? "bg-[#fff6c9]!" : ""}`} value={email} onChange={(e) => setEmail(e.target.value)} placeholder={DEFAULT_EMAIL} />
                </div>
                <button type="submit" className="btn btn-primary btn-lg w-full">
                  Continue
                </button>
              </form>
              <p className="mt-6 text-center text-caption text-ink-muted">
                By continuing you agree to our{" "}
                <a href={LEGAL_LINKS[0].href} target="_blank" rel="noopener noreferrer" className="link-draw text-ink">
                  Privacy Policy
                </a>
                .
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-col">
              {title("Where do your ads run?")}
              <p className="mt-2 text-body text-ink-muted">Signed in as {shownEmail}</p>
              <div className="mt-8 flex flex-col gap-4">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pick(p.id)}
                  disabled={busy !== null}
                  className="finding-card flex items-center gap-4 rounded-lg border border-line bg-raised p-4 text-left hover:border-transparent disabled:cursor-wait"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-md bg-raised shadow-[inset_0_0_0_1px_var(--color-line)]">
                    <Image src={p.logo} alt="" width={40} height={40} className="size-10 object-contain" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-body font-semibold">{p.name}</span>
                    <span className="block text-small text-ink-muted">{p.line}</span>
                  </span>
                  {busy === p.id ? (
                    <span aria-label="Connecting" className="onb-spinner" />
                  ) : (
                    <span className="inline-flex items-center gap-2 text-small font-semibold text-indigo">
                      Connect
                      <ArrowLeft className="rotate-180" />
                    </span>
                  )}
                </button>
              ))}
              </div>
            </div>
          )}

          {step === 2 && account && (
            <div className="flex flex-col">
              {title(platform.title)}
              <div className="mt-8 flex flex-col gap-2 rounded-lg bg-surface p-6 shadow-[inset_0_0_0_1.5px_rgb(55_59_139/0.28)]">
                <span className="flex items-center gap-2 text-caption font-semibold text-indigo">
                  <Image src={platform.logo} alt="" width={20} height={20} className="size-5 object-contain" />
                  {platform.name}
                </span>
                <span className="text-lede font-semibold">Admin</span>
                <span className="text-body tabular-nums">
                  {platform.idLabel} {id}
                </span>
                <span className="text-small text-ink-muted">{account.email}</span>
              </div>
              <button type="button" onClick={sync} className="btn btn-primary btn-lg mt-6 w-full">
                Sync data
              </button>
            </div>
          )}

          {step === 3 && syncState === "loading" && (
            <div aria-live="polite" className="flex flex-col gap-4">
              {title("Syncing your data…")}
              <p className="text-ink-muted">This usually takes about a minute. Keep this page open.</p>
              {SYNC_ROWS.map((label, i) => (
                <div key={label} className="flex items-center gap-4 rounded-md bg-surface p-4">
                  {i < row ? (
                    // finished: a tick in a circle of the button's indigo
                    <span aria-hidden="true" className="-mx-0.5 grid size-5 place-items-center rounded-full bg-indigo text-raised">
                      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    </span>
                  ) : (
                    <span aria-hidden="true" className={i === row ? "onb-spinner" : "size-4 rounded-full border-2 border-indigo/20"} />
                  )}
                  <span className="flex-1 font-medium">{label}</span>
                  <span className="text-small text-ink-muted">{i < row ? "Done" : i === row ? "Working…" : "Waiting"}</span>
                </div>
              ))}
            </div>
          )}

          {step === 3 && syncState === "error" && (
            <div className="flex flex-col gap-4">
              {title("The sync didn't finish.")}
              <p role="alert" className="text-ink-muted">
                {error}
              </p>
              <button type="button" onClick={sync} className="btn btn-primary btn-lg w-full">
                Try again
              </button>
            </div>
          )}

          {step < 3 && error && (
            <p role="alert" className="mt-6 rounded-md bg-butter px-4 py-2 text-small text-gold-text">
              {error}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}