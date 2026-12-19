import type { AssetCategory } from "./types";

/**
 * Stress test: apply a market shock to the user's own holdings.
 * Scenarios are illustrative, loosely modelled on past episodes. They are not forecasts.
 */
export type Shock = Partial<Record<Exclude<AssetCategory, "debt">, number>> & { fx?: number }; // fractions, e.g. -0.3; fx = base-currency move vs others

export interface Scenario {
  id: string;
  label: string;
  blurb: string;
  shock: Shock;
}

export const SCENARIOS: Scenario[] = [
  { id: "gfc", label: "2008-style crisis", blurb: "Stocks −50%, property −20%, crypto −70%, gold +5%", shock: { stocks: -0.5, retirement: -0.35, property: -0.2, crypto: -0.7, gold: 0.05, other: -0.2 } },
  { id: "rates", label: "2022 rate shock", blurb: "Stocks −25%, crypto −65%, property −5%", shock: { stocks: -0.25, retirement: -0.18, crypto: -0.65, property: -0.05 } },
  { id: "crypto", label: "Crypto winter", blurb: "Crypto −75%", shock: { crypto: -0.75 } },
  { id: "property", label: "Property slump", blurb: "Property −25%", shock: { property: -0.25 } },
  { id: "currency", label: "Your currency falls 20%", blurb: "Holdings in other currencies gain 25% in your terms", shock: { fx: -0.2 } },
];

export interface StressItem {
  name: string;
  category: AssetCategory;
  value: number; // in base currency (debt as a positive number)
  currency: string; // native currency of the holding
}

export interface StressResult {
  before: number;
  after: number;
  change: number;
  changePct: number;
  hits: { name: string; change: number }[]; // biggest absolute moves first
}

export function applyShock(items: StressItem[], shock: Shock, base: string): StressResult {
  let before = 0;
  let after = 0;
  const hits: { name: string; change: number }[] = [];
  for (const it of items) {
    const sign = it.category === "debt" ? -1 : 1;
    let v = it.value;
    if (it.category !== "debt") v *= 1 + (shock[it.category] ?? 0);
    // A weaker base currency makes foreign holdings (and foreign debts) worth more in base terms.
    if (shock.fx && it.currency !== base) v /= 1 + shock.fx;
    before += sign * it.value;
    after += sign * v;
    const change = sign * (v - it.value);
    if (Math.abs(change) > 0.005) hits.push({ name: it.name, change });
  }
  hits.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const change = after - before;
  return { before, after, change, changePct: before !== 0 ? (change / Math.abs(before)) * 100 : 0, hits };
}

/** How long savings last if income stops. */
export function runway(cash: number, liquid: number, spending: number | null) {
  if (!spending || spending <= 0) return null;
  return { cashMonths: cash / spending, liquidMonths: liquid / spending };
}
