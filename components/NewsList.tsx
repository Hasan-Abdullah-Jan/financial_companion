"use client";

import { Empty, Skeleton } from "./ui";
import { useFetch } from "@/lib/hooks";
import type { NewsItem } from "@/lib/types";
import { useNow } from "@/lib/useNow";

function ago(iso: string, now: number): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const m = Math.max(1, Math.round((now - t) / 60000));
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

export function NewsList({ topics, symbols = [], limit = 25 }: { topics: string[]; symbols?: string[]; limit?: number }) {
  const fetchedAt = useNow();
  const query = topics.filter((t) => t.trim().length >= 3).join(",");
  const tickers = symbols.filter((s) => !s.includes("/")).slice(0, 5).join(",");
  const url = query ? `/api/news?topics=${encodeURIComponent(query)}${tickers ? `&symbols=${encodeURIComponent(tickers)}` : ""}` : null;
  const { data, error, loading } = useFetch<{ items: NewsItem[] }>(url, 10 * 60_000);

  if (!query) return <Empty title="No topics yet">Add topics or watchlist symbols to personalise your feed.</Empty>;
  if (loading) return <div className="space-y-3">{Array.from({ length: Math.min(limit, 5) }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>;
  if (error) return <Empty title="News is unavailable right now">{error}. Please try again shortly.</Empty>;
  const items = (data?.items ?? []).slice(0, limit);
  if (!items.length) return <Empty title="No recent stories">Nothing in the last 3 days for these topics.</Empty>;

  return (
    <ul className="divide-y divide-line">
      {items.map((n) => (
        <li key={n.url}>
          <a href={n.url} target="_blank" rel="noopener noreferrer nofollow" className="group block py-3">
            <p className="leading-snug group-hover:text-accent">{n.title}</p>
            <p className="mt-1 text-xs text-muted">
              {n.source}
              {fetchedAt > 0 && n.publishedAt && ` · ${ago(n.publishedAt, fetchedAt)}`}
            </p>
          </a>
        </li>
      ))}
    </ul>
  );
}
