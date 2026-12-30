import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { HeroV2 } from "@/components/v2/HeroV2";
import { Pillars } from "@/components/v2/Pillars";
import { Proof } from "@/components/v2/Proof";
import { PillarSee } from "@/components/v2/PillarSee";
import { PillarAct } from "@/components/v2/PillarAct";
import { PillarAsk } from "@/components/v2/PillarAsk";
import { CaseStudies } from "@/components/v2/CaseStudies";
import { Trust } from "@/components/v2/Trust";
import { Pricing } from "@/components/v2/Pricing";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Faq } from "@/components/sections/Faq";
import { Cta } from "@/components/sections/Cta";
import { ConnectFilm, LearnsFilm, DailyFilm, DecideFilm } from "@/components/v2/StepFilms";

export const metadata: Metadata = {
  title: "DigitalMantra AI Agent · Advertising intelligence",
  description:
    "DigitalMantra AI Agent: one AI analyst for Google Ads, Meta Ads and ChatGPT Ads. Know where your ad money is going, and where it should go next.",
  robots: { index: false },
};

/** SITE-COPY.md §13 */
const STEPS = [
  { n: "01", title: "Connect your ad accounts.", body: "Sign in with your platform account. No spreadsheets or uploads.", Preview: ConnectFilm },
  { n: "02", title: "It learns your business.", body: "It reads your history and builds a picture of how you normally perform.", Preview: LearnsFilm },
  { n: "03", title: "It watches every day.", body: "It reviews your accounts daily and flags what has changed.", Preview: DailyFilm },
  { n: "04", title: "You decide.", body: "You get a ranked list of what to do, with the evidence, and you choose what to act on.", Preview: DecideFilm },
];

/**
 * The team's "Ready-to-Use FAQs" (12). Kept to their wording; changed only where the page's
 * confirmed scope differs (all three platforms, two agents plus scheduled WhatsApp updates)
 * and where an answer was a note to the team rather than copy (10, 12).
 */
import { FAQS } from "@/lib/faq"; // shared with the signed-in Help centre

/**
 * The landing page (/). The first draft's landing is archived at /archive/2026-11-landing (dev only).
 */
export default function LandingV2() {
  return (
    <div className="page-in">
      <Nav />
      <main id="main">
        <HeroV2 />
        <Pillars />
        <div id="agents">
          <PillarSee />
          <PillarAct />
          <PillarAsk />
        </div>
        <Proof />
        <CaseStudies />
        <Trust />
        <HowItWorks stages={STEPS} heading="How it works." sub="From connected to useful." />
        <Pricing />
        <Faq items={FAQS} title="Questions before you connect." lede="What it connects to, what it will and won't do, and where the numbers come from." />
        <Cta
          title="Find out where your ad money is going."
          body="See DigitalMantra AI Agent on your own accounts. Less wasted spend, better decisions and stronger returns, starting with the budget you already have."
          ground="spend"
          secondary={{ label: "Talk to us", href: "https://digitalmantra.in/contact-us/" }}
        />
      </main>
      <Footer />
    </div>
  );
}
