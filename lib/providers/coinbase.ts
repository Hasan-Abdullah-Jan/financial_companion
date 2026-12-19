import "server-only";
import { cacheLife } from "next/cache";
import type { Quote, Result, SeriesPoint } from "../types";
import { num } from "../validate";
import { getJson } from "./http";

/**
 * Coinbase Exchange public market data: real, keyless prices for crypto pairs
 * and for gold via PAX Gold (PAXG, one token = one fine troy ounce held in vault).
 */
const BASE = "https://api.exchange.coinbase.com";

const NAMES: Record<string, string> = {
  BTC: "Bitcoin", ETH: "Ethereum", SOL: "Solana", XRP: "XRP", ADA: "Cardano", DOGE: "Dogecoin",
  LTC: "Litecoin", DOT: "Polkadot", AVAX: "Avalanche", LINK: "Chainlink", USDT: "Tether", USDC: "USD Coin",
};

/** Maps an app symbol to a Coinbase product id, or null when it is not a crypto/gold pair. */
export function coinbaseProduct(symbol: string): string | null {
  if (symbol === "XAU/USD") return "PAXG-USD";
  const m = /^([A-Z0-9]{2,10})\/(USD|USDT|USDC|EUR|GBP|BTC|ETH)$/.exec(symbol);
  if (!m || ["EUR", "GBP", "USD", "JPY", "CHF", "AUD", "CAD"].includes(m[1])) return null; // FX pairs are not on Coinbase
  return `${m[1]}-${m[2]}`;
}

type Candle = [number, number, number, number, number, number]; // time, low, high, open, close, volume

async function candles(product: string, days: number): Promise<Candle[] | null> {
  const out: Candle[] = [];
  const end = Math.floor(Date.now() / 86_400_000) * 86_400; // today 00:00 UTC
  for (let page = 0; out.length < days && page < 7; page++) {
    const to = end - page * 300 * 86_400;
    const from = to - 299 * 86_400;
    const r = await getJson(`${BASE}/products/${product}/candles?granularity=86400&start=${new Date(from * 1000).toISOString()}&end=${new Date(to * 1000).toISOString()}`);
    if (!r.ok || !Array.isArray(r.data)) return page ? out : null;
    if (!r.data.length) break;
    out.push(...(r.data as Candle[]));
  }
  return out.sort((a, b) => a[0] - b[0]).slice(-days);
}

/** Daily history cached for hours; failures are thrown so they are never cached. */
async function history(product: string, days: number): Promise<Candle[]> {
  "use cache";
  cacheLife("hours");
  const c = await candles(product, days);
  if (!c || !c.length) throw new Error("no-history");
  return c;
}

export async function coinbaseQuote(symbol: string): Promise<Result<Quote>> {
  "use cache";
  const product = coinbaseProduct(symbol);
  if (!product) return { ok: false, error: "Not a crypto pair" };
  const [stats, hist] = await Promise.all([getJson(`${BASE}/products/${product}/stats`), history(product, 365).catch(() => null)]);
  const d = stats.ok ? (stats.data as Record<string, string>) : null;
  const last = num(d?.last);
  const open = num(d?.open);
  if (!d || last === null || open === null || open === 0) {
    cacheLife({ stale: 30, revalidate: 30, expire: 60 });
    return { ok: false, error: stats.ok ? "Unknown pair" : stats.error };
  }
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  const closes = (hist ?? []).map((c) => c[4]);
  const base = product.split("-")[0];
  const gold = base === "PAXG";
  return {
    ok: true,
    data: {
      symbol,
      name: gold ? "Gold (spot proxy)" : (NAMES[base] ?? base),
      currency: product.split("-")[1],
      price: last,
      previousClose: open,
      change: last - open,
      changePct: ((last - open) / open) * 100,
      high52: closes.length ? Math.max(...closes, last) : undefined,
      low52: closes.length ? Math.min(...closes, last) : undefined,
      exchange: "Coinbase",
      asOf: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
      demo: false,
      source: "Coinbase",
      note: gold ? "Priced via PAX Gold (PAXG), a token backed 1:1 by a troy ounce of gold; tracks spot closely." : "Change is over the last 24 hours (crypto trades around the clock).",
    },
  };
}

export async function coinbaseSeries(symbol: string, days: number): Promise<Result<SeriesPoint[]>> {
  const product = coinbaseProduct(symbol);
  const c = product ? await history(product, days).catch(() => null) : null;
  if (!c) return { ok: false, error: "No history available" };
  return { ok: true, data: c.map((x) => ({ t: new Date(x[0] * 1000).toISOString().slice(0, 10), c: x[4] })) };
}
