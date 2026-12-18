/** Builds a GDELT query from topics; quotes multi-word phrases. */
export function buildQuery(topics: string[]): string | null {
  const terms = topics
    .map((t) => t.replace(/["()]/g, "").trim())
    .filter((t) => t.length >= 3)
    .slice(0, 8)
    .map((t) => (t.includes(" ") ? `"${t}"` : t));
  if (!terms.length) return null;
  const core = terms.length === 1 ? terms[0] : `(${terms.join(" OR ")})`;
  return `${core} sourcelang:english`;
}

const SUFFIX = /[,.]?\s+(inc|incorporated|corp|corporation|co|company|ltd|limited|plc|ag|sa|nv|se|holdings?|group|class [a-c])\.?$/i;

/**
 * Turns a security name into a news topic ("Apple Inc." → "Apple"). Tickers make
 * poor search terms (SPY, ARM, ALL), so funds and unnamed symbols are skipped.
 */
export function newsTopic(name: string | undefined): string | null {
  if (!name || /\b(ETF|fund|trust|index|spot)\b/i.test(name)) return null;
  let n = name.trim();
  for (let i = 0; i < 3 && SUFFIX.test(n); i++) n = n.replace(SUFFIX, "").trim();
  return n.length >= 3 ? n : null;
}
