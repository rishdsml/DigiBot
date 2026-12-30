"use client"; // error boundaries must be Client Components

import { Manrope } from "next/font/google";
import { StatusPage } from "@/components/StatusPage";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], weight: ["400", "500", "600"] });

/** The root layout itself failed: same page as error.tsx, with its own document (Next requires it). */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body>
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
        />
      </body>
    </html>
  );
}
