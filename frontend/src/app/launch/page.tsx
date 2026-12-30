import type { Metadata } from "next";
import { Launch } from "@/components/launch/Launch";
import { devOnly } from "@/lib/dev-only";

export const metadata: Metadata = {
  title: "Dashboard launch film · DigitalMantra",
  robots: { index: false },
};

export default function LaunchPage() {
  devOnly();
  return <Launch />;
}
