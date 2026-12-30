"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { DASHBOARD_URL, useSignedIn } from "@/lib/session";
import { COMPANY_LINKS } from "@/lib/site";
import { DigibotOops, type OopsKind } from "@/components/DigibotOops";

/**
 * Full-page states: a page that isn't there (404) and a page that broke (error boundary).
 * Same frame as sign-in (logo bar, soft blue floor), one sentence of what happened, and the way
 * out that fits who is looking: the dashboard and Help when signed in, home and Contact when not.
 * Digibot, the mascot, says oops: sat down, scratching its head, a speech bubble with ? or !.
 */
const CONTACT = COMPANY_LINKS.find((l) => l.label === "Contact")!.href;

export function StatusPage({
  kind = "failed",
  eyebrow,
  title,
  body,
  primary,
  footnote,
}: {
  /** what Digibot's bubble shows: "missing" for 404, "failed" for a crash */
  kind?: OopsKind;
  eyebrow: string;
  title: string;
  body: string;
  /** replaces the usual first action (the error page's Try again) */
  primary?: ReactNode;
  footnote?: ReactNode;
}) {
  const signedIn = useSignedIn();
  const home = signedIn ? { href: DASHBOARD_URL, label: "Go to dashboard" } : { href: "/", label: "Go to home" };

  return (
    <div className="onb relative flex min-h-svh flex-col">
      <header className="px-6 pt-4">
        <div data-scrolled="true" className="nav-bar flex items-center">
          <Link href={home.href} aria-label={signedIn ? "DigitalMantra, back to the dashboard" : "DigitalMantra, back to home"}>
            <Image src="/digitalmantra-logo.webp" alt="DigitalMantra" width={968} height={258} priority className="h-7 w-auto" />
          </Link>
        </div>
      </header>

      <main id="main" className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-[560px] text-center">
          <DigibotOops kind={kind} className="mx-auto h-auto w-56" />

          <p className="mt-8 text-small font-semibold tracking-[0.08em] text-gold-text uppercase">{eyebrow}</p>
          <h1 className="mt-3 text-balance text-h2 font-semibold">{title}</h1>
          <p className="mx-auto mt-4 max-w-[440px] text-pretty text-body text-ink-muted">{body}</p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {primary ?? (
              <Link href={home.href} className="btn btn-primary w-full sm:w-auto">
                {home.label}
              </Link>
            )}
            {primary && (
              <Link href={home.href} className="btn btn-secondary w-full sm:w-auto">
                {home.label}
              </Link>
            )}
            {signedIn ? (
              <Link href="/dashboard/help" className="btn btn-secondary w-full sm:w-auto">
                Get help
              </Link>
            ) : (
              <a href={CONTACT} target="_blank" rel="noopener noreferrer" className="btn btn-secondary w-full sm:w-auto">
                Contact us
              </a>
            )}
          </div>
          {footnote && <p className="mt-8 text-caption text-ink-muted">{footnote}</p>}
        </div>
      </main>
    </div>
  );
}
