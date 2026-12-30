import type { Metadata } from "next";
import { Dashboard } from "@/components/dash-v3/Dashboard";
import { RequireSignIn } from "@/components/v2/RequireSignIn";

export const metadata: Metadata = {
  title: "Dashboard · DigitalMantra AI Agent",
  description: "Account overview, trend and recommendations for a connected ad account.",
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <RequireSignIn>
      <Dashboard />
    </RequireSignIn>
  );
}
