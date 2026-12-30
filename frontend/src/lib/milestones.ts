/**
 * Product milestones for the landing page (SITE-COPY.md §5). Supplied by the client.
 * Fill `value` (as it should read, e.g. "₹12 Cr" or "1,200+"); leave null until supplied.
 */
export type Milestone = { value: string | null; label: string };

export const MILESTONES: Milestone[] = [
  { value: null, label: "ad accounts analysed" },
  { value: null, label: "of ad spend reviewed" },
  { value: null, label: "of wasted spend found" },
  { value: null, label: "recommendations delivered" },
];
