import type { Asset, AssetCategory, SeriesPoint } from "./types";
import type { NetWorth, PriceMap, Rates } from "./wealth";
import { convert, nativeValue } from "./wealth";

export interface SeriesStats {
  from: string;
  to: string;
  start: number;
  end: number;
  returnPct: number;
  annualizedReturnPct: number | null; // only for periods of at least ~1 year
  volatilityPct: number; // annualised std-dev of daily returns
  maxDrawdownPct: number; // worst peak-to-trough fall, negative
  high: number;
  low: number;
  fromHighPct: number; // distance of the last price from the period high
  observations: number;
}

/** Return, risk and drawdown from daily closes — computed, never estimated by the AI. */
export function seriesStats(points: SeriesPoint[], tradingDaysPerYear = 252): SeriesStats | null {
  const p = points.filter((x) => Number.isFinite(x.c) && x.c > 0);
  if (p.length < 3) return null;
  const closes = p.map((x) => x.c);
  const rets: number[] = [];
  for (let i = 1; i < closes.length; i++) rets.push(Math.log(closes[i] / closes[i - 1]));
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const variance = rets.reduce((a, r) => a + (r - mean) ** 2, 0) / Math.max(1, rets.length - 1);
  let peak = closes[0];
  let mdd = 0;
  for (const c of closes) {
    peak = Math.max(peak, c);
    mdd = Math.min(mdd, c / peak - 1);
  }
  const start = closes[0];
  const end = closes[closes.length - 1];
  const days = (Date.parse(p[p.length - 1].t) - Date.parse(p[0].t)) / 86_400_000;
  const years = days / 365.25;
  const high = Math.max(...closes);
  return {
    from: p[0].t,
    to: p[p.length - 1].t,
    start,
    end,
    returnPct: (end / start - 1) * 100,
    annualizedReturnPct: years >= 0.95 ? (Math.pow(end / start, 1 / years) - 1) * 100 : null,
    volatilityPct: Math.sqrt(variance * tradingDaysPerYear) * 100,
    maxDrawdownPct: mdd * 100,
    high,
    low: Math.min(...closes),
    fromHighPct: (end / high - 1) * 100,
    observations: p.length,
  };
}

const LIQUID: AssetCategory[] = ["cash", "stocks", "crypto", "gold"];

export interface Xray {
  currency: string;
  netWorth: number;
  assets: number;
  debt: number;
  debtToAssetsPct: number | null;
  liquidPct: number; // share of assets you could sell within days
  currencyExposure: { currency: string; value: number; share: number }[];
  categories: { category: AssetCategory; share: number }[];
  topHolding: { name: string; share: number } | null;
  holdings: number;
  unrealised: { gain: number; pct: number } | null;
  emergencyMonths: number | null; // cash ÷ monthly spending, when spending is known
  flags: string[]; // factual observations
}

/** Portfolio X-ray: structure, exposures and resilience, from the user's own data. */
export function portfolioXray(assets: Asset[], nw: NetWorth, prices: PriceMap, rates: Rates, monthlySpending?: number): Xray {
  const byCcy = new Map<string, number>();
  let liquid = 0;
  let top: { name: string; value: number } | null = null;
  for (const a of assets) {
    if (a.category === "debt") continue;
    const v = nw.perAsset[a.id];
    if (v === null || v === undefined) continue;
    const ccy = nativeValue(a, prices)?.currency ?? a.currency;
    byCcy.set(ccy, (byCcy.get(ccy) ?? 0) + v);
    if (LIQUID.includes(a.category)) liquid += v;
    if (!top || v > top.value) top = { name: a.name, value: v };
  }
  const cash = nw.byCategory.find((c) => c.category === "cash")?.value ?? 0;
  const currencyExposure = [...byCcy.entries()]
    .map(([currency, value]) => ({ currency, value, share: nw.assets > 0 ? value / nw.assets : 0 }))
    .sort((a, b) => b.value - a.value);
  const x: Xray = {
    currency: nw.currency,
    netWorth: nw.total,
    assets: nw.assets,
    debt: nw.debt,
    debtToAssetsPct: nw.assets > 0 ? (nw.debt / nw.assets) * 100 : null,
    liquidPct: nw.assets > 0 ? (liquid / nw.assets) * 100 : 0,
    currencyExposure,
    categories: nw.byCategory.map((c) => ({ category: c.category, share: c.share })),
    topHolding: top && nw.assets > 0 ? { name: top.name, share: top.value / nw.assets } : null,
    holdings: assets.length,
    unrealised: nw.totalGain ? { gain: nw.totalGain.gain, pct: nw.totalGain.pct } : null,
    emergencyMonths: monthlySpending && monthlySpending > 0 ? cash / monthlySpending : null,
    flags: [],
  };
  const f = x.flags;
  if (x.topHolding && x.topHolding.share >= 0.4) f.push(`Single largest holding (“${x.topHolding.name}”) is ${Math.round(x.topHolding.share * 100)}% of assets.`);
  if (x.liquidPct < 25 && nw.assets > 0) f.push(`Only ${Math.round(x.liquidPct)}% of assets are liquid (cash, listed securities, crypto, gold).`);
  const foreign = currencyExposure.filter((c) => c.currency !== nw.currency).reduce((s, c) => s + c.share, 0);
  if (foreign >= 0.3) f.push(`${Math.round(foreign * 100)}% of assets are in currencies other than ${nw.currency}, so exchange rates move your net worth.`);
  if (x.debtToAssetsPct !== null && x.debtToAssetsPct >= 50) f.push(`Debt equals ${Math.round(x.debtToAssetsPct)}% of assets.`);
  if (x.emergencyMonths !== null) f.push(`Cash covers about ${x.emergencyMonths.toFixed(1)} months of spending.`);
  return x;
}

/** Converts a money amount between currencies for tools; null if a rate is missing. */
export function convertAmount(amount: number, from: string, to: string, rates: Rates) {
  const v = convert(amount, from, to, rates);
  return v === null ? null : { amount: v, rate: v / amount };
}
