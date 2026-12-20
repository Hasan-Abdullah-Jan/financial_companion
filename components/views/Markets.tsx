"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AlertForm } from "../AlertForm";
import { LineChart } from "../LineChart";
import { NewsList } from "../NewsList";
import { Button, Card, Change, DataBadge, Empty, PageHeader, Skeleton } from "../ui";
import { Watchlist } from "../Watchlist";
import { price } from "@/lib/format";
import { useFetch, useQuotes } from "@/lib/hooks";
import { actions, useAppState, useHydrated } from "@/lib/store";
import { newsTopic } from "@/lib/newsQuery";
import type { SeriesPoint, SymbolMatch } from "@/lib/types";
import { normalizeSymbol } from "@/lib/validate";

const RANGES = ["1M", "3M", "6M", "1Y", "5Y"] as const;

function Search() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  const { data, loading, error } = useFetch<{ results: SymbolMatch[] }>(debounced ? `/api/search?q=${encodeURIComponent(debounced)}` : null);
  const open = (s: string) => {
    setQ("");
    router.push(`/markets?symbol=${encodeURIComponent(s)}`);
  };
  return (
    <div className="relative">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          const s = normalizeSymbol(q);
          if (e.key === "Enter" && s) open(data?.results[0]?.symbol ?? s);
        }}
        placeholder="Search stocks, ETFs, gold, crypto — e.g. Apple, VOO, XAU/USD"
        aria-label="Search markets"
        className="py-3! text-base"
      />
      {debounced && q && (
        <div className="absolute z-10 mt-2 max-h-80 w-full overflow-auto rounded-xl border border-line bg-panel shadow-2xl">
          {loading ? (
            <p className="p-4 text-sm text-muted">Searching…</p>
          ) : error ? (
            <p className="p-4 text-sm text-down">{error}</p>
          ) : !data?.results.length ? (
            <p className="p-4 text-sm text-muted">No matches. Press Enter to open “{q.toUpperCase()}” directly.</p>
          ) : (
            data.results.map((r) => (
              <button key={`${r.symbol}-${r.exchange}`} onClick={() => open(r.symbol)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-panel-2">
                <span className="w-24 shrink-0 font-medium">{r.symbol}</span>
                <span className="flex-1 truncate text-sm">{r.name}</span>
                <span className="text-xs text-muted">{[r.exchange, r.country].filter(Boolean).join(" · ")}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function Detail({ symbol }: { symbol: string }) {
  const s = useAppState();
  const [range, setRange] = useState<(typeof RANGES)[number]>("3M");
  const [alertOpen, setAlertOpen] = useState(false);
  const { map, loading, data, live } = useQuotes([symbol]);
  const series = useFetch<{ points: SeriesPoint[] }>(`/api/series?symbol=${encodeURIComponent(symbol)}&range=${range}`);
  const q = map[symbol];
  const watching = s.watchlist.includes(symbol);
  const err = data?.errors[0]?.error;
  const topic = newsTopic(q?.name);

  const explain = q
    ? `Help me understand ${q.name} (${symbol}). As of ${q.asOf} it trades at ${price(q.price)} ${q.currency}, ${q.changePct >= 0 ? "up" : "down"} ${Math.abs(q.changePct).toFixed(2)}% on the day${q.low52 && q.high52 ? `, with a 52-week range of ${price(q.low52)}–${price(q.high52)}` : ""}. What kinds of factors typically drive moves like this, and what should I research before forming a view?`
    : "";

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">{symbol}</h2>
            <DataBadge demo={q ? q.demo : live === null ? null : !live} />
          </div>
          <p className="text-sm text-muted">{q ? [q.name, q.exchange, q.currency].filter(Boolean).join(" · ") : loading ? "Loading…" : (err ?? "Unavailable")}</p>
        </div>
        {q ? (
          <div className="text-right">
            <p className="text-3xl font-semibold tabular">{price(q.price)}</p>
            <p className="text-sm">
              <span className="tabular text-muted">{q.change >= 0 ? "+" : "−"}{price(Math.abs(q.change))} </span>
              <Change value={q.changePct} />
            </p>
          </div>
        ) : (
          loading && <Skeleton className="h-12 w-32" />
        )}
      </div>

      <div className="mt-5 mb-3 flex gap-1" role="tablist" aria-label="Chart range">
        {RANGES.map((r) => (
          <button key={r} role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={`rounded-md px-2.5 py-1 text-xs ${range === r ? "bg-panel-2 text-text" : "text-muted hover:text-text"}`}>
            {r}
          </button>
        ))}
      </div>
      {series.loading ? <Skeleton className="h-[220px]" /> : series.error ? <Empty title="Chart unavailable">{series.error}</Empty> : <LineChart points={series.data?.points ?? []} />}

      {q && (
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            ["Previous close", price(q.previousClose)],
            ["52-week low", q.low52 ? price(q.low52) : "—"],
            ["52-week high", q.high52 ? price(q.high52) : "—"],
            ["As of", q.asOf],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-panel-2 p-3">
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="mt-0.5 tabular">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {q && (
        <p className="mt-2 text-[11px] text-muted">
          Source: {q.source}
          {q.note ? ` · ${q.note}` : ""}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant={watching ? "ghost" : "primary"} onClick={() => actions.toggleWatch(symbol)}>
          {watching ? "✓ Watching" : "Add to watchlist"}
        </Button>
        <Button variant="ghost" onClick={() => setAlertOpen((o) => !o)}>
          Set alert
        </Button>
        {q && (
          <Link href={`/companion?q=${encodeURIComponent(explain)}`} className="inline-flex items-center rounded-lg border border-line px-3.5 py-2 text-sm font-medium hover:bg-panel-2">
            Explain this move with AI
          </Link>
        )}
      </div>
      {alertOpen && (
        <div className="mt-4 rounded-xl border border-line p-4">
          <AlertForm symbol={symbol} onDone={() => setAlertOpen(false)} />
        </div>
      )}

      {topic && (
        <div className="mt-6">
          <h3 className="mb-1 text-sm font-medium text-muted">Latest on {topic}</h3>
          <NewsList topics={[topic]} symbols={[symbol]} limit={5} />
        </div>
      )}
    </Card>
  );
}

export function Markets() {
  const params = useSearchParams();
  const symbol = normalizeSymbol(params.get("symbol"));
  const { watchlist } = useAppState();
  const hydrated = useHydrated();
  return (
    <>
      <PageHeader title="Markets" subtitle="Prices, charts and context for stocks, ETFs, metals and crypto worldwide." />
      <div className="space-y-5">
        <Search />
        <div className="grid items-start gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">{symbol ? <Detail key={symbol} symbol={symbol} /> : <Empty title="Search for any asset">Or pick one from your watchlist.</Empty>}</div>
          <Card title="Watchlist">{hydrated && <Watchlist symbols={watchlist} />}</Card>
        </div>
      </div>
    </>
  );
}
