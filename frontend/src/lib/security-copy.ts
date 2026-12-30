/**
 * Data and security wording, in one place. The landing (`v2/Trust.tsx`) shows only the key points;
 * the full answers live in the dashboard's Profile & Settings (`dash-v3/Settings.tsx`).
 *
 * Only claims the technical team's own documents state are published:
 *   [contract]  the brother's API contract (SISTER DOC.pdf): Bearer token on every endpoint
 *   [prd]       References/Product Documentation.pdf §1.4, §2.1, §2.4, §4, NAV-06
 *   [faq]       DigitalMantra_AI_Agent_Ready_to_Use_FAQs.pdf, Q04, Q06, Q10
 *   [tech]      the technical team's answers of 23 Dec 2026: read-only access ("We don't make changes",
 *               never "can't"), tokens stored encrypted, every request checked against the account it asks for
 * Anything not decided yet is left out (listed at the end of TOPICS). The team's answers are in
 * web/SECURITY-QUESTIONS.md. Never mention email verification.
 */

/** The three points the landing leads with. */
export const KEY_POINTS = [
  {
    t: "Read-only access",
    b: "The agents read your ad data to analyse it. We don't make changes to your account; every change is yours.", // [faq Q06; tech]
  },
  {
    t: "Encrypted sign-in",
    b: "You connect through Google's own sign-in, and we never ask for your password. The tokens that let us read your account are stored encrypted.", // [prd §4; faq Q04/Q10; tech]
  },
  {
    t: "Only your account, only for you",
    b: "Every request is checked against the account it asks for, so one customer's sign-in can't fetch another's data.", // [contract; tech]
  },
];

export type Topic = { t: string; live: string };

/** The full answers, for Settings. */
export const TOPICS: Topic[] = [
  {
    t: "Access to Google Ads",
    live: "DigitalMantra reads your ad account to analyse it and recommend changes. We don't make changes to your account; every change is made by you.", // [faq Q06; tech]
  },
  {
    t: "Authentication",
    live: "Google sign-in connects your account, and we never ask for your Google password. After that, every request for dashboard data must carry your sign-in, and pages that show account data open only for signed-in users.", // [prd §4 OA-01, NAV-06; faq Q04/Q10; contract]
  },
  {
    t: "Where it's stored",
    live: "Your ad data is stored in the platform's own structured database after it is retrieved and cleaned. The sign-in tokens that let us read your account are stored encrypted, linked to your user account.", // [prd §1.4, §2.1; tech]
  },
  {
    t: "Who can access it",
    live: "Requests for your account's data must carry your sign-in, and each one is checked against the account it asks for, so one customer's sign-in can't fetch another's data. The AI agents read it only through a fixed library of predefined analyses; they don't write their own database queries.", // [contract; prd §2.4; tech]
  },
  {
    t: "Disconnect or delete",
    live: "From the profile menu you can disconnect your ad account, which stops syncing it, or delete your DigitalMantra account. Neither changes anything in your ad account.", // the profile menu's own actions
  },
  // Left out on purpose (technical team, 23 Dec 2026): hosting (GCP planned, not deployed), staff access
  // (not defined), retention (not decided), how long deletion takes. Add a topic here once each is decided.
];
