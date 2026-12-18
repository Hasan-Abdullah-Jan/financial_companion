import "server-only";
import { cacheLife } from "next/cache";
import { demoQuote, demoSearch, demoSeries } from "../demo";
import type { Quote, Result, SeriesPoint, SymbolMatch } from "../types";
import { num } from "../validate";
import { getJson, today } from "./http";

const BASE = "https://api.twelvedata.com";
const key = () => process.env.TWELVE_DATA_API_KEY ?? "";
export const marketLive = () => key().length > 0;

type TDError = { status?: string; message?: string };
const tdError = (d: unknown): string | null => {
  const e = d as TDError;
  return e && e.status === "error" ? e.message || "Market data error" : null;
};

async function fetchQuote(symbol: string): Promise<Result<Quote>> {
  "use cache";
  const r = await getJson(`${BASE}/quote?symbol=${encodeURIComponent(symbol)}&apikey=${key()}`);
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
    },
  };
}

async function fetchSeries(symbol: string, days: number): Promise<Result<SeriesPoint[]>> {
  "use cache";
  const r = await getJson(
    `${BASE}/time_series?symbol=${encodeURIComponent(symbol)}&interval=1day&outputsize=${days}&apikey=${key()}`,
  );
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

async function fetchSearch(q: string): Promise<Result<SymbolMatch[]>> {
  "use cache";
  const r = await getJson(`${BASE}/symbol_search?symbol=${encodeURIComponent(q)}&outputsize=12&apikey=${key()}`);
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

export function getQuote(symbol: string): Promise<Result<Quote>> {
  return marketLive() ? fetchQuote(symbol) : Promise.resolve({ ok: true, data: demoQuote(symbol, today()) });
}

export function getSeries(symbol: string, days: number): Promise<Result<SeriesPoint[]>> {
  return marketLive() ? fetchSeries(symbol, days) : Promise.resolve({ ok: true, data: demoSeries(symbol, days, today()) });
}

export function searchSymbols(q: string): Promise<Result<SymbolMatch[]>> {
  return marketLive() ? fetchSearch(q) : Promise.resolve({ ok: true, data: demoSearch(q) });
}
