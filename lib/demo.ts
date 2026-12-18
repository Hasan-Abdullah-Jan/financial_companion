import type { Indicator, Quote, SeriesPoint, SymbolMatch } from "./types";

/**
 * Deterministic synthetic market data used when no API key is configured.
 * Every value produced here is flagged `demo: true` and labelled in the UI.
 */
const SEEDS: Record<string, { name: string; price: number; currency: string; type: string }> = {
  AAPL: { name: "Apple Inc.", price: 230, currency: "USD", type: "Common Stock" },
  MSFT: { name: "Microsoft Corp.", price: 430, currency: "USD", type: "Common Stock" },
  NVDA: { name: "NVIDIA Corp.", price: 140, currency: "USD", type: "Common Stock" },
  GOOGL: { name: "Alphabet Inc.", price: 180, currency: "USD", type: "Common Stock" },
  AMZN: { name: "Amazon.com Inc.", price: 200, currency: "USD", type: "Common Stock" },
  TSLA: { name: "Tesla Inc.", price: 250, currency: "USD", type: "Common Stock" },
  SPY: { name: "SPDR S&P 500 ETF", price: 590, currency: "USD", type: "ETF" },
  "XAU/USD": { name: "Gold Spot", price: 2650, currency: "USD", type: "Physical Currency" },
  "BTC/USD": { name: "Bitcoin", price: 95000, currency: "USD", type: "Digital Currency" },
  "ETH/USD": { name: "Ethereum", price: 3400, currency: "USD", type: "Digital Currency" },
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFor(symbol: string) {
  return SEEDS[symbol] ?? { name: symbol, price: 20 + (hash(symbol) % 480), currency: "USD", type: "Common Stock" };
}

export function demoSeries(symbol: string, days: number, today: string): SeriesPoint[] {
  const s = seedFor(symbol);
  const rand = rng(hash(symbol));
  const end = new Date(`${today}T00:00:00Z`);
  const raw: number[] = [];
  let p = 1;
  for (let i = 0; i < days; i++) {
    p *= 1 + (rand() - 0.48) * 0.03;
    raw.push(p);
  }
  const scale = s.price / raw[raw.length - 1];
  return raw.map((v, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - (days - 1 - i));
    return { t: d.toISOString().slice(0, 10), c: +(v * scale).toFixed(2) };
  });
}

export function demoQuote(symbol: string, today: string): Quote {
  const s = seedFor(symbol);
  const series = demoSeries(symbol, 260, today);
  const last = series[series.length - 1].c;
  const prev = series[series.length - 2].c;
  const closes = series.map((p) => p.c);
  return {
    symbol,
    name: s.name,
    currency: s.currency,
    price: last,
    previousClose: prev,
    change: +(last - prev).toFixed(2),
    changePct: +(((last - prev) / prev) * 100).toFixed(2),
    high52: Math.max(...closes),
    low52: Math.min(...closes),
    exchange: "DEMO",
    asOf: today,
    demo: true,
  };
}

export function demoSearch(q: string): SymbolMatch[] {
  const needle = q.trim().toUpperCase();
  return Object.entries(SEEDS)
    .filter(([sym, v]) => sym.includes(needle) || v.name.toUpperCase().includes(needle))
    .map(([symbol, v]) => ({ symbol, name: v.name, exchange: "DEMO", country: "", type: v.type, currency: v.currency }));
}

export function demoIndicators(today: string): Indicator[] {
  return [
    { id: "inflation", label: "US inflation (CPI, YoY)", value: 2.7, unit: "%", asOf: today, demo: true },
    { id: "fedfunds", label: "Fed funds rate", value: 4.33, unit: "%", asOf: today, demo: true },
    { id: "us10y", label: "US 10-year yield", value: 4.4, unit: "%", asOf: today, demo: true },
    { id: "unemployment", label: "US unemployment", value: 4.2, unit: "%", asOf: today, demo: true },
  ];
}
