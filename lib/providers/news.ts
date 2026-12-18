import "server-only";
import { cacheLife } from "next/cache";
import { cleanTitle, fromFinnhub, rankForTopics, type FinnhubArticle } from "../newsQuery";
import type { NewsItem } from "../types";
import { getJson } from "./http";

export { buildQuery } from "../newsQuery";

/** GDELT timestamps look like 20261218T120000Z. */
function gdeltDate(s: string): string {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(s);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : "";
}

// GDELT allows one request every 5 seconds per IP; space out this instance's calls.
let nextSlot = 0;
async function gate() {
  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  nextSlot = Math.max(now, nextSlot) + 5200;
  if (wait) await new Promise((r) => setTimeout(r, wait));
}

/**
 * Real headlines only — never fabricated. Failures throw so they are not cached:
 * the last good result keeps being served while GDELT is slow or rate-limiting.
 */
export async function getNews(query: string): Promise<NewsItem[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86_400 });
  await gate();
  const url =
    "https://api.gdeltproject.org/api/v2/doc/doc?mode=ArtList&format=json&sort=DateDesc&timespan=3d&maxrecords=40&query=" +
    encodeURIComponent(query);
  const r = await getJson(url, undefined, 25_000);
  if (!r.ok) throw new Error("news-unavailable");
  const seen = new Set<string>();
  const items: NewsItem[] = [];
  for (const a of (r.data as { articles?: Record<string, string>[] }).articles ?? []) {
    const title = cleanTitle(a.title ?? "");
    const k = title.toLowerCase();
    if (!title || !a.url?.startsWith("http") || seen.has(k)) continue;
    seen.add(k);
    items.push({ title, url: a.url, source: a.domain ?? "", publishedAt: gdeltDate(a.seendate ?? ""), image: a.socialimage || undefined });
  }
  return items.slice(0, 25);
}

// ---- Finnhub (optional key): reliable financial news, cached once for all users ----

const FINNHUB = "https://finnhub.io/api/v1";
const finnhubKey = () => process.env.FINNHUB_API_KEY ?? "";
export const finnhubLive = () => finnhubKey().length > 0;

async function finnhub(path: string): Promise<FinnhubArticle[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 86_400 });
  const r = await getJson(`${FINNHUB}${path}&token=${finnhubKey()}`);
  if (!r.ok || !Array.isArray(r.data)) throw new Error("news-unavailable");
  return r.data as FinnhubArticle[];
}

/** General market news filtered to the user's topics, plus company news for watchlist tickers. */
export async function getFinnhubNews(topics: string[], symbols: string[], from: string, to: string): Promise<NewsItem[]> {
  const general = finnhub("/news?category=general");
  const company = symbols.slice(0, 5).map((s) => finnhub(`/company-news?symbol=${encodeURIComponent(s)}&from=${from}&to=${to}`).catch(() => []));
  const [g, ...c] = await Promise.all([general, ...company]);
  const ranked = rankForTopics(fromFinnhub([g]), fromFinnhub(c).slice(0, 10), topics);
  return ranked.map((a) => ({ title: a.title, url: a.url, source: a.source, publishedAt: a.publishedAt, image: a.image }));
}
