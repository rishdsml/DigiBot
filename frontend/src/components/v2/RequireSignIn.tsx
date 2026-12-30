"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SIGNUP_URL } from "@/lib/site";

/**
 * No dashboard without signing in: the page renders only when the sign-in token
 * (localStorage "token", set by /signup) is present; otherwise it goes to sign-in.
 * Nothing of the dashboard is drawn before the check, so it never flashes.
 * Wraps the /dashboard routes only; the film recorder (/clips) renders the dashboard directly.
 */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("token")) setOk(true);
    else router.replace(SIGNUP_URL);
  }, [router]);

  return ok ? <>{children}</> : null;
}
