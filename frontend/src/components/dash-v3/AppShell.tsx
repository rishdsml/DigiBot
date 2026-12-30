"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { TopNav, ACCOUNTS, AssistantDrawer } from "./Dashboard";
import { Settings } from "./Settings";
import { Digibot } from "./Digibot";
import "./dash-v3.css";

type Section = "profile" | "brief";

/** Pages beside the dashboard ask the shell to open Settings (e.g. a Help answer's "Open morning brief"). */
export const openSettings = (section?: Section) => window.dispatchEvent(new CustomEvent("dv:settings", { detail: section }));

/**
 * The signed-in frame for pages beside the dashboard (Help, Campaigns): the same ground, the same
 * nav (its section tabs link back to the dashboard), the same Profile & Settings sheet, and
 * Digibot in its corner, so the assistant is never more than a click away.
 */
export function AppShell({ active, label, children }: { active: string; /** the page's name, for Digibot's context */ label: string; children: ReactNode }) {
  const [settings, setSettings] = useState(false);
  const [section, setSection] = useState<Section | undefined>();
  const [assistant, setAssistant] = useState(false);
  const router = useRouter();
  const account = ACCOUNTS[0];

  const open = (s?: Section) => {
    setSection(s);
    setSettings(true);
  };
  useEffect(() => {
    const on = (e: Event) => {
      setSection((e as CustomEvent<Section | undefined>).detail);
      setSettings(true);
    };
    window.addEventListener("dv:settings", on);
    return () => window.removeEventListener("dv:settings", on);
  }, []);

  return (
    <div className="dash dv3 relative isolate min-h-svh">
      <div aria-hidden="true" className="dv-ground" />
      <TopNav page="other" active={active} onSettings={open} />
      <main className="dash-wrap pb-32">{children}</main>
      <Digibot hidden={assistant || settings} onOpen={() => setAssistant(true)} />
      <Settings open={settings} onClose={() => setSettings(false)} account={account} section={section} />
      <AssistantDrawer
        open={assistant}
        onClose={() => setAssistant(false)}
        context={[
          { k: "Account", v: `${account.name} · ${account.platform}` },
          { k: "Date range", v: "Last 7 days" },
          { k: "Viewing", v: label },
        ]}
        onGo={(id) => router.push(`/dashboard#${id}`)}
      />
    </div>
  );
}
