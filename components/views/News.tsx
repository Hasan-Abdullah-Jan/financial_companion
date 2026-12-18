"use client";

import { useState } from "react";
import { NewsList } from "../NewsList";
import { Button, Card, PageHeader, Skeleton } from "../ui";
import { useWatchlistTopics } from "@/lib/hooks";
import { actions, useAppState, useHydrated } from "@/lib/store";

const SUGGESTED = ["stock market", "inflation", "interest rates", "gold", "bitcoin", "oil prices", "real estate", "earnings", "central bank", "emerging markets"];

export function News() {
  const s = useAppState();
  const hydrated = useHydrated();
  const [draft, setDraft] = useState("");
  const [withWatchlist, setWithWatchlist] = useState(true);
  const { topics: companies, ready } = useWatchlistTopics(s.watchlist);
  const topics = [...s.interests, ...(withWatchlist ? companies : [])];

  const add = (t: string) => {
    const v = t.trim().replace(/\s+/g, " ").slice(0, 40);
    if (v.length < 3 || s.interests.some((x) => x.toLowerCase() === v.toLowerCase()) || s.interests.length >= 8) return;
    actions.setInterests([...s.interests, v]);
    setDraft("");
  };

  return (
    <>
      <PageHeader title="News" subtitle="Real headlines from the last 3 days, filtered to what you follow." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Your feed" className="lg:col-span-2">
          {hydrated && ready ? <NewsList key={topics.join("|")} topics={topics} symbols={withWatchlist ? s.watchlist : []} /> : <Skeleton className="h-40" />}
        </Card>
        <Card title="Interests">
          {hydrated && (
            <>
              <ul className="flex flex-wrap gap-2">
                {s.interests.map((t) => (
                  <li key={t} className="flex items-center gap-1 rounded-full border border-line py-1 pr-1.5 pl-3 text-sm">
                    {t}
                    <button aria-label={`Remove ${t}`} className="px-1 text-muted hover:text-down" onClick={() => actions.setInterests(s.interests.filter((x) => x !== t))}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>
              <form
                className="mt-4 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  add(draft);
                }}
              >
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a topic (max 8)" maxLength={40} aria-label="New topic" />
                <Button type="submit" variant="ghost" disabled={s.interests.length >= 8}>
                  Add
                </Button>
              </form>
              <p className="mt-4 mb-2 text-xs text-muted">Suggestions</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED.filter((x) => !s.interests.includes(x)).map((x) => (
                  <button key={x} onClick={() => add(x)} className="rounded-full bg-panel-2 px-2.5 py-1 text-xs text-muted hover:text-text">
                    + {x}
                  </button>
                ))}
              </div>
              <label className="mt-5 flex items-center gap-2 text-sm">
                <input type="checkbox" className="w-auto!" checked={withWatchlist} onChange={(e) => setWithWatchlist(e.target.checked)} />
                Include watchlist companies ({companies.join(", ") || "none"})
              </label>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
