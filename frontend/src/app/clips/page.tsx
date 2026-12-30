import type { Metadata } from "next";
import { ClipFilm } from "@/components/film/ClipFilm";
import { devOnly } from "@/lib/dev-only";

export const metadata: Metadata = { title: "Product clips · DigitalMantra", robots: { index: false } };
/** An internal filming page: it waits for the shot id in the URL rather than streaming a placeholder. */
export const instant = false;

/** Landing-page product clips filmed on the real dashboard: /clips?shot=overview */
export default async function ClipsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  devOnly();
  const q = await searchParams;
  return <ClipFilm shot={typeof q.shot === "string" ? q.shot : "hero-a"} rec={"record" in q} />;
}
