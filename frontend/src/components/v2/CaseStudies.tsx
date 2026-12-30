/**
 * New landing · Client case studies (team request 05). Real, permitted cases only: the section
 * renders nothing on the live site until CASES has entries. In development an empty template
 * shows the agreed structure (challenge → insight → action → verified result) so the slot can
 * be reviewed. Use anonymised names ("An education group in Pune") when a brand hasn't agreed.
 */
type Case = { client: string; sector: string; challenge: string; insight: string; action: string; result: string };

export const CASES: Case[] = [];

const DEV = process.env.NODE_ENV === "development";
const STEPS: [keyof Case, string][] = [
  ["challenge", "Client challenge"],
  ["insight", "Insight identified"],
  ["action", "Action taken"],
  ["result", "Verified result"],
];

export function CaseStudies() {
  if (!CASES.length && !DEV) return null;
  const items: Case[] = CASES.length
    ? CASES
    : [{ client: "Client name or anonymised description", sector: "Sector", challenge: "—", insight: "—", action: "—", result: "—" }];

  return (
    <section aria-labelledby="cases-title" className="border-t border-line bg-bg py-section">
      <div className="mx-auto max-w-[1104px] px-6">
        <p className="text-caption font-medium uppercase tracking-[0.08em] text-ink-muted">
          Case studies
          {!CASES.length && <span className="ml-3 rounded-full bg-butter/70 px-2 py-0.5 normal-case tracking-normal text-gold-text">Template · hidden until real cases are supplied</span>}
        </p>
        <h2 id="cases-title" className="mt-4 max-w-[600px] text-balance text-h2">
          What it found, and what changed.
        </h2>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {items.map((c) => (
            <article key={c.client} className="rounded-[24px] bg-surface p-7">
              <p className="text-small font-medium">{c.client}</p>
              <p className="text-caption text-ink-muted">{c.sector}</p>
              <ol className="mt-6 flex flex-col">
                {STEPS.map(([k, label], i) => (
                  <li key={k} className="grid grid-cols-[28px_1fr] gap-3 border-t border-line py-3.5">
                    <span className={`grid size-6 place-items-center rounded-full text-[11px] tabular-nums ${i === 3 ? "bg-mint text-mint-text" : "bg-raised text-indigo"}`}>{i + 1}</span>
                    <span>
                      <span className="block text-caption text-ink-muted">{label}</span>
                      <span className={`block text-small ${i === 3 ? "font-medium" : ""}`}>{c[k]}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
