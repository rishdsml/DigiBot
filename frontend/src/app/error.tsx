"use client"; // error boundaries must be Client Components

import { useEffect } from "react";
import { StatusPage } from "@/components/StatusPage";

/** A page that broke while rendering: say so plainly, offer Try again and a way out. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";

  return (
    <>
      <title>Something went wrong · DigitalMantra AI Agent</title>
      <StatusPage
        eyebrow="Something went wrong"
        title="This page didn't load."
        body="Something broke on our side while showing it. Nothing in your account has changed; trying again usually fixes it."
        primary={
          <button type="button" onClick={() => retry()} className="btn btn-primary w-full sm:w-auto">
            Try again
          </button>
        }
        footnote={digest ? <>If it keeps happening, mention reference {digest} when you contact us.</> : undefined}
      />
    </>
  );
}
