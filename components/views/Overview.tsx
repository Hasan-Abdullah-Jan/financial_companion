"use client";

import Link from "next/link";
import { ask } from "../companion/AskPanel";
import { DailyBrief } from "../DailyBrief";
import { HealthCard } from "../health/HealthCard";
import { Indicators } from "../Indicators";
import { NetWorthHero } from "../NetWorthHero";
import { NewsList } from "../NewsList";
import { Onboarding } from "../Onboarding";
import { Card, Skeleton } from "../ui";
import { Watchlist } from "../Watchlist";
import { useDailySnapshot, useWatchlistTopics } from "@/lib/hooks";
import { useAppState, useHydrated } from "@/lib/store";
import { useFinances } from "@/lib/useFinances";
import { useNow } from "@/lib/useNow";

const PROMPTS = [
  { q: "What's the single most useful thing I can do with my money this month?", finances: true },
  { q: "Compare Bitcoin, gold and the S&P 500 over the past year, risk included" },
  { q: "What do today's interest rates and inflation mean for my savings?", finances: true },
];

function greeting(now: number) {
  const h = new Date(now).getHours();
  return h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function Overview() {
  const s = useAppState();
  const hydrated = useHydrated();
  const now = useNow();
  const { nw, health, cash, loading, demo } = useFinances();
  const runwayMonths = s.profile.spending ? cash / s.profile.spending : null;
  useDailySnapshot(nw, loading || demo, s.assets.length > 0);
  const companies = useWatchlistTopics(s.watchlist);

  if (hydrated && !s.onboarded) return <Onboarding />;

  return (
    <div className="space-y-6">
      <header className="anim-rise flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{now ? new Date(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : " "}</p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{now ? greeting(now) : "Welcome"}.</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/wealth" className="press rounded-lg border border-line px-3 py-2 text-sm hover:bg-white/[0.04]">
            + Add holding
          </Link>
          <button onClick={() => ask()} className="btn-primary press hidden rounded-lg px-3 py-2 text-sm font-semibold text-accent-ink sm:block md:hidden">
            Ask companion
          </button>
        </div>
      </header>

      <div className="stagger grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <NetWorthHero nw={nw} history={s.history} health={health} runwayMonths={runwayMonths} loading={loading} hydrated={hydrated} />
          <HealthCard health={hydrated ? health : null} />
          {hydrated && <DailyBrief nw={nw} loading={loading} />}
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
          <Card title="Ask your companion">
            <div className="space-y-2">
              {PROMPTS.map((p) => (
                <button
                  key={p.q}
                  onClick={() => ask(p.q, p.finances)}
                  className="block w-full rounded-xl border border-line px-3 py-2.5 text-left text-sm text-muted transition hover:border-accent/50 hover:text-text"
                >
                  {p.q}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted">
              Tip: press <kbd className="rounded border border-line px-1">/</kbd> on any page.
            </p>
          </Card>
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
    </div>
  );
}
