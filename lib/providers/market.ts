import "server-only";
import { cacheLife } from "next/cache";
import { demoQuote, demoSearch, demoSeries } from "../demo";
import type { Quote, Result, SeriesPoint, SymbolMatch } from "../types";
import { num } from "../validate";
import { coinbaseProduct, coinbaseQuote, coinbaseSeries } from "./coinbase";
import { getJson, today } from "./http";

/**
 * Market data tiers, most authoritative first:
 *   1. Twelve Data (TWELVE_DATA_API_KEY) — stocks, ETFs, indices, FX, spot metals, crypto worldwide.
 *   2. Coinbase (no key) — real crypto prices, and gold via PAXG, when Twelve Data is absent or fails.
 *   3. Labelled demo data — only when neither can price the symbol.
 */
const BASE = "https://api.twelvedata.com";
const key = () => process.env.TWELVE_DATA_API_KEY ?? "";
export const marketLive = () => key().length > 0;
// The key travels in a header, so it never appears in URLs or upstream logs.
const auth = () => ({ headers: { Authorization: `apikey ${key()}` } });

type TDError = { status?: string; message?: string };
const tdError = (d: unknown): string | null => {
  const e = d as TDError;
  return e && e.status === "error" ? e.message || "Market data error" : null;
};

async function tdQuote(symbol: string): Promise<Result<Quote>> {
  "use cache";
  const r = await getJson(`${BASE}/quote?symbol=${encodeURIComponent(symbol)}`, auth());
  const err = !r.ok ? r.error : tdError(r.data);
  if (err || !r.ok) {
    cacheLife({ stale: 30, revalidate: 30, expire: 60 });
    return { ok: false, error: err ?? "Market data error" };
  }
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 }); // 5 min — protects free-tier credits
  const d = r.data as Record<string, unknown> & { fifty_two_week?: Record<string, unknown> };
  const price = num(d.close);
  const prev = num(d.previous_close);
  if (price === null || prev === null) return { ok: false, error: "No price available" };
  return {
    ok: true,
    data: {
      symbol,
      name: String(d.name ?? symbol),
      currency: String(d.currency ?? "USD"),
      price,
      previousClose: prev,
      change: num(d.change) ?? price - prev,
      changePct: num(d.percent_change) ?? ((price - prev) / prev) * 100,
      high52: num(d.fifty_two_week?.high) ?? undefined,
      low52: num(d.fifty_two_week?.low) ?? undefined,
      exchange: d.exchange ? String(d.exchange) : undefined,
      asOf: String(d.datetime ?? today()),
      demo: false,
      source: "Twelve Data",
      note: d.is_market_open === false ? "Market closed — last close shown." : undefined,
    },
  };
}

async function tdSeries(symbol: string, days: number): Promise<Result<SeriesPoint[]>> {
  "use cache";
  const r = await getJson(`${BASE}/time_series?symbol=${encodeURIComponent(symbol)}&interval=1day&outputsize=${days}`, auth());
  const err = !r.ok ? r.error : tdError(r.data);
  if (err || !r.ok) {
    cacheLife({ stale: 30, revalidate: 30, expire: 60 });
    return { ok: false, error: err ?? "Market data error" };
  }
  cacheLife("hours");
  const values = ((r.data as { values?: Record<string, unknown>[] }).values ?? [])
    .map((v) => ({ t: String(v.datetime).slice(0, 10), c: num(v.close) }))
    .filter((p): p is SeriesPoint => p.c !== null)
    .reverse(); // provider returns newest first
  return { ok: true, data: values };
}

async function tdSearch(q: string): Promise<Result<SymbolMatch[]>> {
  "use cache";
  const r = await getJson(`${BASE}/symbol_search?symbol=${encodeURIComponent(q)}&outputsize=12`, auth());
  const err = !r.ok ? r.error : tdError(r.data);
  if (err || !r.ok) {
    cacheLife({ stale: 30, revalidate: 30, expire: 60 });
    return { ok: false, error: err ?? "Search failed" };
  }
  cacheLife("days");
  const data = ((r.data as { data?: Record<string, unknown>[] }).data ?? []).map((m) => ({
    symbol: String(m.symbol),
    name: String(m.instrument_name ?? ""),
    exchange: String(m.exchange ?? ""),
    country: String(m.country ?? ""),
    type: String(m.instrument_type ?? ""),
    currency: String(m.currency ?? ""),
  }));
  return { ok: true, data };
}

export async function getQuote(symbol: string): Promise<Result<Quote>> {
  if (marketLive()) {
    const r = await tdQuote(symbol);
    if (r.ok || !coinbaseProduct(symbol)) return r;
  }
  if (coinbaseProduct(symbol)) {
    const r = await coinbaseQuote(symbol);
    if (r.ok) return r;
  }
  return { ok: true, data: demoQuote(symbol, today()) };
}

/** True for markets that trade every day (crypto, and gold when priced via PAXG). */
export const tradesAllWeek = (symbol: string) => coinbaseProduct(symbol) !== null && !(marketLive() && symbol.startsWith("XAU/"));

/** Daily history. `days` counts trading days (252 ≈ 1 year); 24/7 markets get the same calendar span. */
export async function getSeries(symbol: string, days: number): Promise<Result<SeriesPoint[]>> {
  if (tradesAllWeek(symbol)) days = Math.round((days * 365) / 252);
  if (marketLive()) {
    const r = await tdSeries(symbol, days);
    if (r.ok || !coinbaseProduct(symbol)) return r;
  }
  if (coinbaseProduct(symbol)) {
    const r = await coinbaseSeries(symbol, days);
    if (r.ok) return r;
  }
  return { ok: true, data: demoSeries(symbol, days, today()) };
}

export function searchSymbols(q: string): Promise<Result<SymbolMatch[]>> {
  return marketLive() ? tdSearch(q) : Promise.resolve({ ok: true, data: demoSearch(q) });
}
