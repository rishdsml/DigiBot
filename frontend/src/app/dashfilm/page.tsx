import type { Metadata } from "next";
import { DashFilm } from "@/components/film/DashFilm";
import { devOnly } from "@/lib/dev-only";

export const metadata: Metadata = { title: "Dashboard film · DigitalMantra", robots: { index: false } };

export default function DashFilmPage() {
  devOnly();
  return <DashFilm />;
}
