import "server-only";
import { cacheLife } from "next/cache";
import type { NewsItem, Result } from "../types";
import { getJson } from "./http";

export { buildQuery } from "../newsQuery";

/** GDELT timestamps look like 20261218T120000Z. */
function gdeltDate(s: string): string {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(s);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : "";
}

/**
 * Real headlines only — this function never fabricates news. On failure the UI
 * shows an empty state rather than placeholder stories.
 */
export async function getNews(query: string): Promise<Result<NewsItem[]>> {
  "use cache";
  const url =
    "https://api.gdeltproject.org/api/v2/doc/doc?mode=ArtList&format=json&sort=DateDesc&timespan=3d&maxrecords=40&query=" +
    encodeURIComponent(query);
  const r = await getJson(url, undefined, 10000);
  if (!r.ok) {
    cacheLife({ stale: 30, revalidate: 60, expire: 120 });
    return { ok: false, error: "News is temporarily unavailable" };
  }
  cacheLife("minutes");
  const seen = new Set<string>();
  const items: NewsItem[] = [];
  for (const a of (r.data as { articles?: Record<string, string>[] }).articles ?? []) {
    const title = (a.title ?? "").trim();
    const k = title.toLowerCase();
    if (!title || !a.url?.startsWith("http") || seen.has(k)) continue;
    seen.add(k);
    items.push({ title, url: a.url, source: a.domain ?? "", publishedAt: gdeltDate(a.seendate ?? ""), image: a.socialimage || undefined });
  }
  return { ok: true, data: items.slice(0, 25) };
}
