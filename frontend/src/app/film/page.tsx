import type { Metadata } from "next";
import { Film } from "@/components/film/Film";
import { devOnly } from "@/lib/dev-only";

export const metadata: Metadata = {
  title: "Product film · DigitalMantra",
  robots: { index: false },
};

export default function FilmPage() {
  devOnly();
  return <Film />;
}
