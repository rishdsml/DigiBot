import { notFound } from "next/navigation";

/**
 * Internal pages (the film recorders, loop previews) draw the dashboard without signing in.
 * They exist only on the dev server, where the films are recorded; a production build answers 404.
 */
export function devOnly() {
  if (process.env.NODE_ENV === "production") notFound();
}
