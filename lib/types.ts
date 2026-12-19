export const ASSET_CATEGORIES = [
  "cash",
  "stocks",
  "crypto",
  "gold",
  "property",
  "retirement",
  "other",
  "debt",
] as const;
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<AssetCategory, string> = {
  cash: "Cash & savings",
  stocks: "Stocks & funds",
  crypto: "Crypto",
  gold: "Gold & metals",
  property: "Property",
  retirement: "Retirement",
  other: "Other",
  debt: "Debt (liability)",
};

/**
 * A holding is either valued manually (`value`) or priced live
 * (`symbol` × `quantity`). Debt is stored as a positive number and subtracted.
 */
export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  currency: string; // ISO 4217, e.g. "USD"
  value?: number; // manual valuation in `currency`
  symbol?: string; // market symbol for live pricing, e.g. "AAPL", "XAU/USD"
  quantity?: number;
  costBasis?: number; // optional total amount paid, in `currency`
  updatedAt: string; // ISO date
}

export interface Goal {
  id: string;
  name: string;
  target: number; // in base currency, today's money
  saved: number; // amount already set aside (ignored when trackNetWorth)
  trackNetWorth: boolean; // e.g. financial independence: progress = net worth
  monthly: number; // planned monthly contribution
  deadline: string; // YYYY-MM
  createdAt: string;
}

export type AlertKind = "above" | "below" | "move";
export interface PriceAlert {
  id: string;
  symbol: string;
  kind: AlertKind; // above/below a price, or a daily move of ±threshold %
  threshold: number;
  active: boolean;
  createdAt: string;
  lastTriggeredAt?: string;
}

export interface NetWorthSnapshot {
  date: string; // YYYY-MM-DD
  value: number;
  currency: string;
}

/** Monthly cash flow in the base currency; null until the user tells us. */
export interface MoneyProfile {
  income: number | null; // take-home pay per month
  spending: number | null; // typical spending per month
}

export interface AppState {
  version: 1;
  baseCurrency: string;
  assets: Asset[];
  watchlist: string[];
  alerts: PriceAlert[];
  interests: string[];
  history: NetWorthSnapshot[];
  goals: Goal[];
  profile: MoneyProfile;
  privacy: boolean; // blur amounts on screen
  onboarded: boolean;
}

export interface Quote {
  symbol: string;
  name: string;
  currency: string;
  price: number;
  change: number;
  changePct: number;
  previousClose: number;
  high52?: number;
  low52?: number;
  exchange?: string;
  asOf: string;
  demo: boolean;
  source: string; // data provider shown to the user
  note?: string; // caveat, e.g. a proxy instrument
}

export interface SeriesPoint {
  t: string; // YYYY-MM-DD
  c: number;
}

export interface SymbolMatch {
  symbol: string;
  name: string;
  exchange: string;
  country: string;
  type: string;
  currency: string;
}

export interface NewsItem {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  image?: string;
}

export interface Indicator {
  id: string;
  label: string;
  value: number;
  unit: "%";
  asOf: string;
  demo: boolean;
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
