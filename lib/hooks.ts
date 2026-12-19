"use client";

import { useEffect, useMemo, useState } from "react";
import { computeNetWorth, type NetWorth, type PriceMap, type Rates } from "./wealth";
import { newsTopic } from "./newsQuery";
import type { Quote } from "./types";
import { actions, useAppState } from "./store";

type Fetched<T> = { data: T | null; error: string | null; loading: boolean };

/** Minimal fetch hook: aborts on change, optional polling, never throws. */
export function useFetch<T>(url: string | null, refreshMs = 0): Fetched<T> {
  const [res, setRes] = useState<Fetched<T> & { url: string | null }>({ data: null, error: null, loading: !!url, url });

  useEffect(() => {
    if (!url) return;
    let ctrl: AbortController | null = null;
    const load = async () => {
      ctrl?.abort();
      ctrl = new AbortController();
      try {
        const r = await fetch(url, { signal: ctrl.signal });
        const body = await r.json();
        if (r.ok) setRes({ data: body as T, error: null, loading: false, url });
        else setRes((p) => ({ ...p, error: body?.error ?? `Error ${r.status}`, loading: false, url }));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setRes((p) => ({ ...p, error: "Network error", loading: false, url }));
      }
    };
    void load();
    const timer = refreshMs ? setInterval(() => document.visibilityState === "visible" && load(), refreshMs) : null;
    return () => {
      ctrl?.abort();
      if (timer) clearInterval(timer);
    };
  }, [url, refreshMs]);

  // A new URL means the previous result is stale until the next response arrives.
  if (res.url !== url) return { data: null, error: null, loading: !!url };
  return res;
}

export type QuotesResponse = { quotes: Quote[]; errors: { symbol: string; error: string }[]; live: boolean };

export function useQuotes(symbols: string[], refreshMs = 60_000) {
  const key = [...new Set(symbols)].sort().join(",");
  const r = useFetch<QuotesResponse>(key ? `/api/quote?symbols=${encodeURIComponent(key)}` : null, refreshMs);
  const map = useMemo(() => Object.fromEntries((r.data?.quotes ?? []).map((q) => [q.symbol, q])) as Record<string, Quote>, [r.data]);
  return { ...r, map, live: r.data?.live ?? null };
}

export function useRates() {
  return useFetch<{ rates: Rates; updated: string }>("/api/fx");
}

/** Live net worth across currencies, priced holdings and FX. */
export function usePortfolio(): { nw: NetWorth; prices: PriceMap; rates: Rates; loading: boolean; demo: boolean; fxError: string | null } {
  const s = useAppState();
  const symbols = s.assets.flatMap((a) => (a.symbol ? [a.symbol] : []));
  const quotes = useQuotes(symbols, 5 * 60_000);
  const fx = useRates();
  const { nw, prices, rates } = useMemo(() => {
    const prices: PriceMap = Object.fromEntries(Object.values(quotes.map).map((q) => [q.symbol, { price: q.price, currency: q.currency }]));
    // Without FX, same-currency holdings still count; cross-currency ones are flagged as unpriced.
    const rates: Rates = fx.data?.rates ?? {};
    return { nw: computeNetWorth(s.assets, prices, rates, s.baseCurrency), prices, rates };
  }, [s.assets, s.baseCurrency, quotes.map, fx.data]);
  return { nw, prices, rates, loading: quotes.loading || fx.loading, demo: quotes.live === false, fxError: fx.error };
}

/** Stores one net-worth point per day (local only) once every holding is priced. */
export function useDailySnapshot(nw: NetWorth, loading: boolean, hasAssets: boolean) {
  useEffect(() => {
    if (loading || !hasAssets || nw.unpriced.length) return;
    const today = new Date().toISOString().slice(0, 10);
    actions.recordSnapshot(today, Math.round(nw.total * 100) / 100, nw.currency);
  }, [nw.total, nw.currency, nw.unpriced.length, loading, hasAssets]);
}

/** News topics derived from watchlist company names (tickers are ambiguous search terms). */
export function useWatchlistTopics(symbols: string[]): { topics: string[]; ready: boolean } {
  const { map, loading } = useQuotes(symbols);
  const topics = useMemo(() => [...new Set(symbols.map((s) => newsTopic(map[s]?.name)).filter((t): t is string => !!t))], [symbols, map]);
  return { topics, ready: !loading };
}
