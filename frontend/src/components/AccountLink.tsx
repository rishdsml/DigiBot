"use client";

import { useAccountAction } from "@/lib/session";

/** A plain-text "Sign Up" link for server-rendered places (the footer); "Go to dashboard" when signed in. */
export function AccountLink({ className }: { className?: string }) {
  const a = useAccountAction();
  return (
    <a href={a.href} className={className}>
      {a.label}
    </a>
  );
}
