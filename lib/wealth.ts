import type { Asset, AssetCategory } from "./types";

/** Rates are units of currency per 1 USD (open.er-api.com convention). */
export type Rates = Record<string, number>;
export type PriceMap = Record<string, { price: number; currency: string }>;

export function convert(amount: number, from: string, to: string, rates: Rates): number | null {
  if (from === to) return amount;
  const f = rates[from];
  const t = rates[to];
  if (!f || !t) return null;
  return (amount / f) * t;
}

/** Native value of one holding, or null when its live price is unavailable. */
export function nativeValue(asset: Asset, prices: PriceMap): { amount: number; currency: string } | null {
  if (asset.symbol && typeof asset.quantity === "number") {
    const q = prices[asset.symbol];
    if (!q) return null;
    return { amount: q.price * asset.quantity, currency: q.currency || asset.currency };
  }
  if (typeof asset.value === "number") return { amount: asset.value, currency: asset.currency };
  return null;
}

export interface NetWorth {
  currency: string;
  total: number;
  assets: number;
  debt: number;
  byCategory: { category: AssetCategory; value: number; share: number }[];
  perAsset: Record<string, number | null>;
  /** Unrealised gain per asset with a cost basis, in base currency. */
  gains: Record<string, { gain: number; pct: number }>;
  totalGain: { gain: number; pct: number; cost: number } | null;
  unpriced: string[]; // asset ids excluded for missing price or FX rate
}

export function computeNetWorth(assets: Asset[], prices: PriceMap, rates: Rates, base: string): NetWorth {
  let gross = 0;
  let debt = 0;
  const cat = new Map<AssetCategory, number>();
  const perAsset: Record<string, number | null> = {};
  const gains: Record<string, { gain: number; pct: number }> = {};
  let costSum = 0;
  let gainSum = 0;
  const unpriced: string[] = [];

  for (const a of assets) {
    const nv = nativeValue(a, prices);
    const v = nv ? convert(nv.amount, nv.currency, base, rates) : null;
    perAsset[a.id] = v;
    if (v === null) {
      unpriced.push(a.id);
      continue;
    }
    if (a.category === "debt") debt += Math.abs(v);
    else {
      const cost = a.costBasis ? convert(a.costBasis, a.currency, base, rates) : null;
      if (cost) {
        gains[a.id] = { gain: v - cost, pct: ((v - cost) / cost) * 100 };
        costSum += cost;
        gainSum += v - cost;
      }
      gross += v;
      cat.set(a.category, (cat.get(a.category) ?? 0) + v);
    }
  }

  const byCategory = [...cat.entries()]
    .map(([category, value]) => ({ category, value, share: gross > 0 ? value / gross : 0 }))
    .sort((x, y) => y.value - x.value);

  const totalGain = costSum > 0 ? { gain: gainSum, pct: (gainSum / costSum) * 100, cost: costSum } : null;
  return { currency: base, total: gross - debt, assets: gross, debt, byCategory, perAsset, gains, totalGain, unpriced };
}

/** Plain-language observations — informational, never recommendations. */
export function insights(nw: NetWorth): string[] {
  const out: string[] = [];
  const top = nw.byCategory[0];
  if (top && top.share >= 0.6 && nw.byCategory.length > 0) {
    out.push(`${Math.round(top.share * 100)}% of your assets sit in one category (${top.category}). Concentration amplifies both gains and losses.`);
  }
  if (nw.assets > 0 && nw.debt / nw.assets >= 0.5) {
    out.push(`Debt equals ${Math.round((nw.debt / nw.assets) * 100)}% of your assets.`);
  }
  const cash = nw.byCategory.find((c) => c.category === "cash");
  if (nw.assets > 0 && !cash) out.push("No cash recorded. Many people keep an emergency buffer before investing.");
  if (nw.unpriced.length) out.push(`${nw.unpriced.length} holding(s) excluded: live price or exchange rate unavailable.`);
  return out;
}
