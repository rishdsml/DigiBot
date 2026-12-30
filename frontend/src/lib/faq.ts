/**
 * The v2 FAQ, shared by the landing (FAQ section) and the signed-in Help centre.
 * Wording is the approved landing copy, unchanged; `topic` only groups it for Help.
 */
export type HelpTopic = "start" | "insights" | "whatsapp" | "security";

export const HELP_TOPICS: { id: HelpTopic; label: string; icon: string }[] = [
  { id: "start", label: "Getting started", icon: "M4 10h10M10 4l6 6-6 6" },
  { id: "insights", label: "Agents & insights", icon: "M3 16V4M3 16h14M6 12l3-3 3 2 4-5" },
  { id: "whatsapp", label: "WhatsApp briefs", icon: "M4 4.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-3.5 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z" },
  { id: "security", label: "Account & security", icon: "M10 2.5 4 5v4.5c0 3.6 2.5 6.6 6 7.5 3.5-.9 6-3.9 6-7.5V5z" },
];

export const FAQS: { q: string; a: string[]; topic: HelpTopic }[] = [
  {
    topic: "start",
    q: "What is DigitalMantra AI Agent?",
    a: ["DigitalMantra AI Agent is an AI-powered intelligence platform for Google Ads, Meta Ads and ChatGPT Ads. It analyses account performance, identifies meaningful changes, investigates likely causes and highlights actions that deserve attention."],
  },
  {
    topic: "insights",
    q: "How is it different from my ad platforms' own reporting?",
    a: ["Ad platforms provide campaign performance data and reporting tools. DigitalMantra AI Agent adds a structured analysis layer that connects performance changes with possible causes and recommended next steps, across all your platforms in one view."],
  },
  { topic: "start", q: "Do I need technical expertise to use it?", a: ["No advanced analytical knowledge is required to explore insights. You can review highlighted findings and ask questions about your advertising performance in everyday language."] },
  {
    topic: "start",
    q: "How does it connect to my ad accounts?",
    a: ["You sign in using each platform's own authentication process, such as Google's for Google Ads, and select the accounts you want to analyse. DigitalMantra AI Agent then synchronises the selected historical account data."],
  },
  {
    topic: "insights",
    q: "Can it help identify wasted advertising spend?",
    a: ["It can highlight inefficient spending patterns, budget concerns and unusual performance changes. Any estimate of avoidable spending should be reviewed before being treated as confirmed savings."],
  },
  { topic: "insights", q: "Does it automatically optimise my campaigns?", a: ["No. DigitalMantra AI Agent provides analysis and recommendations. You remain responsible for reviewing and making changes to your campaigns."] },
  {
    topic: "insights",
    q: "What do the AI agents do?",
    a: ["The Reporting Agent detects significant performance changes. The Diagnosis Agent investigates possible reasons behind those changes. Scheduled WhatsApp updates bring the important findings to you each morning."],
  },
  {
    topic: "start",
    q: "How quickly can I start receiving insights?",
    a: ["After you connect an account, the initial data sync begins. It usually takes around two to three minutes, although actual processing time depends on the account and the data being imported."],
  },
  {
    topic: "whatsapp",
    q: "Can I receive performance alerts on WhatsApp?",
    a: ["Yes. Scheduled WhatsApp updates summarise important findings, problems and opportunities. Notification setup is confirmed during onboarding."],
  },
  {
    topic: "security",
    q: "Is my advertising data secure?",
    a: ["Accounts are connected through each platform's own sign-in process, and we never ask for your password. Details of access permissions, data storage, retention and security controls are shared in our privacy and security documentation."],
  },
  {
    topic: "insights",
    q: "Can it replace a performance marketing specialist?",
    a: ["DigitalMantra AI Agent is designed to assist marketers and account managers with monitoring and diagnosis. Campaign strategy, business judgement and implementation decisions remain with you."],
  },
  {
    topic: "security",
    q: "Is it suitable for agencies managing multiple clients?",
    a: ["Its monitoring and diagnosis capabilities are useful to agencies. Talk to us about managing multiple client accounts, team permissions and agency reporting."],
  },
];
