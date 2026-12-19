"use client";

import Link from "next/link";
import { DailyBrief } from "../DailyBrief";
import { Indicators } from "../Indicators";
import { Onboarding } from "../Onboarding";
import { NetWorthCard } from "../NetWorthCard";
import { NewsList } from "../NewsList";
import { Card, Skeleton } from "../ui";
import { Watchlist } from "../Watchlist";
import { useDailySnapshot, usePortfolio, useWatchlistTopics } from "@/lib/hooks";
import { useAppState, useHydrated } from "@/lib/store";
import { insights } from "@/lib/wealth";

const PROMPTS = [
  "Explain inflation and how it affects my savings",
  "What's the difference between an ETF and a mutual fund?",
  "How do interest rates move stock and bond prices?",
];

export function Overview() {
  const s = useAppState();
  const hydrated = useHydrated();
  const { nw, loading, demo } = usePortfolio();
  useDailySnapshot(nw, loading || demo, s.assets.length > 0);
  const notes = hydrated ? insights(nw) : [];
  const companies = useWatchlistTopics(s.watchlist);

  if (hydrated && !s.onboarded) return <Onboarding />;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {hydrated && <DailyBrief nw={nw} loading={loading} />}
        <NetWorthCard nw={nw} history={s.history} loading={loading} hydrated={hydrated} />
        {notes.length > 0 && s.assets.length > 0 && (
          <Card title="Observations">
            <ul className="space-y-2 text-sm">
              {notes.map((n) => (
                <li key={n} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  {n}
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Card title="Ask your companion">
          <div className="flex flex-wrap gap-2">
            {PROMPTS.map((p) => (
              <Link
                key={p}
                href={`/companion?q=${encodeURIComponent(p)}`}
                className="rounded-full border border-line px-3 py-1.5 text-sm text-muted transition hover:border-accent/50 hover:text-text"
              >
                {p}
              </Link>
            ))}
          </div>
        </Card>
        <Card
          title="News for you"
          action={
            <Link href="/news" className="text-xs text-muted hover:text-text">
              All news →
            </Link>
          }
        >
          {hydrated && companies.ready ? <NewsList topics={[...s.interests, ...companies.topics]} symbols={s.watchlist} limit={6} /> : <Skeleton className="h-40" />}
        </Card>
      </div>
      <div className="space-y-5">
        <Card
          title="Watchlist"
          action={
            <Link href="/markets" className="text-xs text-muted hover:text-text">
              Explore →
            </Link>
          }
        >
          {hydrated && <Watchlist symbols={s.watchlist} limit={8} />}
        </Card>
        <Card title="Economy">
          <Indicators />
        </Card>
      </div>
    </div>
  );
}
