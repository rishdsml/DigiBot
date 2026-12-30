import type { Metadata } from "next";
import { StatusPage } from "@/components/StatusPage";

export const metadata: Metadata = { title: "Page not found · DigitalMantra AI Agent", robots: { index: false } };

export default function NotFound() {
  return (
    <StatusPage
      kind="missing"
      eyebrow="404 · Page not found"
      title="This page isn't here."
      body="The link may be old, or the address may have a typo. Nothing in your account has changed."
    />
  );
}
