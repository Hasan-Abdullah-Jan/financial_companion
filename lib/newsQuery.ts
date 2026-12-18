/** Builds a GDELT query from topics; quotes multi-word phrases. */
export function buildQuery(topics: string[]): string | null {
  // Lower-cased, de-duplicated and sorted so users with the same interests share one cache entry.
  const terms = [...new Set(topics.map((t) => t.replace(/["()]/g, "").replace(/\s+/g, " ").trim().toLowerCase()))]
    .filter((t) => t.length >= 3)
    .sort()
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

/** GDELT returns tokenised titles ("rose 3 . 6 % ?"); restore normal punctuation spacing. */
export function cleanTitle(t: string): string {
  return t
    .replace(/(\d)\s+([.,])\s+(\d)/g, "$1$2$3")
    .replace(/\s+([.,:;!?%)\]])/g, "$1")
    .replace(/([(\[$£€])\s+/g, "$1")
    .replace(/\s+(['’])\s*(s|t|re|ve|ll|d|m)\b/gi, "$1$2")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export interface FinnhubArticle {
  datetime?: number; // unix seconds
  headline?: string;
  source?: string;
  url?: string;
  image?: string;
  summary?: string;
}

/** Normalises Finnhub articles, drops empties and duplicates, newest first. */
export function fromFinnhub(lists: FinnhubArticle[][]): { title: string; url: string; source: string; publishedAt: string; image?: string; text: string }[] {
  const seen = new Set<string>();
  const out = [];
  for (const a of lists.flat()) {
    const title = (a.headline ?? "").trim();
    if (!title || !a.url?.startsWith("http") || seen.has(title.toLowerCase())) continue;
    seen.add(title.toLowerCase());
    out.push({
      title,
      url: a.url,
      source: a.source ?? "",
      publishedAt: a.datetime ? new Date(a.datetime * 1000).toISOString() : "",
      image: a.image || undefined,
      text: `${title} ${a.summary ?? ""}`.toLowerCase(),
    });
  }
  return out.sort((x, y) => y.publishedAt.localeCompare(x.publishedAt));
}

/** Keeps general stories mentioning a topic; company stories always pass. Pads with latest if sparse. */
export function rankForTopics<T extends { text: string }>(general: T[], company: T[], topics: string[], limit = 25): T[] {
  const words = topics.map((t) => t.toLowerCase().trim()).filter((t) => t.length >= 3);
  const matched = words.length ? general.filter((a) => words.some((w) => a.text.includes(w))) : general;
  const picked = [...company, ...matched];
  if (picked.length < 8) picked.push(...general.filter((a) => !picked.includes(a)));
  return picked.slice(0, limit);
}
