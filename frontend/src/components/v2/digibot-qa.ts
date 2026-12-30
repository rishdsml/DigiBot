/**
 * The two sample questions Digibot is shown answering, on the landing scenes and in the films
 * (Landing changes brief, 29 Dec 2026). The same two are the starter chips in dash-v3/Digibot.tsx.
 * Every figure is the frontend mock data's own (lib/mock-dashboard.ts): Festive Offers Campaign
 * CPA ₹557.27 vs account ₹530.37, ₹6,130 for 11 conversions; zero-conversion keywords ₹820 + ₹630
 * + ₹390 = ₹1,840; Festival Combo Deal — Limited Time ₹2,180 for 4 conversions.
 */
export const Q_BLEEDING = "Which campaign is bleeding money?";
export const A_BLEEDING =
  "Festive Offers Campaign. It has the highest cost per conversion: ₹557.27 against an account average of ₹530.37. It spent ₹6,130 for 11 conversions.";

export const Q_WASTING = "Which keywords or ad are wasting money?";
export const A_WASTING =
  "Three keywords spent ₹1,840 with no conversions: “festive discount offer” (₹820), “diwali sale near me” (₹630) and “best festive deals” (₹390). The weakest ad is “Festival Combo Deal — Limited Time”: ₹2,180 for 4 conversions.";

export const DIGIBOT_QA: [string, string][] = [
  [Q_BLEEDING, A_BLEEDING],
  [Q_WASTING, A_WASTING],
];
