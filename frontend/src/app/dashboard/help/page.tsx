import type { Metadata } from "next";
import { RequireSignIn } from "@/components/v2/RequireSignIn";
import { AppShell } from "@/components/dash-v3/AppShell";
import { HelpCentre } from "@/components/dash-v3/HelpCentre";

export const metadata: Metadata = { title: "Help · DigitalMantra AI Agent", robots: { index: false } };

export default function HelpPage() {
  return (
    <RequireSignIn>
      <AppShell active="help" label="Help">
        <HelpCentre />
      </AppShell>
    </RequireSignIn>
  );
}
