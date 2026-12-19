"use client";

import { useSyncExternalStore } from "react";
import { ASSET_CATEGORIES, type AppState, type Asset, type Goal, type MoneyProfile, type PriceAlert } from "./types";
import { isCurrency, isFiniteNumber, normalizeSymbol } from "./validate";

/**
 * Local-first store: all personal data lives in this browser's localStorage.
 * Nothing about the user's wealth is sent to a server unless they explicitly
 * share a summary with the AI companion for a question.
 */
const KEY = "fc:v1";

export const DEFAULT_STATE: AppState = {
  version: 1,
  baseCurrency: "USD",
  assets: [],
  watchlist: ["AAPL", "MSFT", "SPY", "XAU/USD", "BTC/USD"],
  alerts: [],
  interests: ["stock market", "inflation", "interest rates"],
  history: [],
  goals: [],
  profile: { income: null, spending: null },
  privacy: false,
  onboarded: false,
};

let state: AppState | null = null;
const listeners = new Set<() => void>();

/** Rebuilds a valid state from untrusted JSON (storage or user import). */
export function sanitize(input: unknown): AppState {
  const s = (input && typeof input === "object" ? input : {}) as Partial<AppState>;
  const str = (v: unknown, max = 80) => (typeof v === "string" ? v.slice(0, max) : "");
  const assets: Asset[] = (Array.isArray(s.assets) ? s.assets : []).flatMap((a): Asset[] => {
    if (!a || typeof a !== "object" || !str(a.id) || !str(a.name)) return [];
    if (!ASSET_CATEGORIES.includes(a.category) || !isCurrency(a.currency)) return [];
    const symbol = a.symbol ? normalizeSymbol(a.symbol) ?? undefined : undefined;
    const quantity = isFiniteNumber(a.quantity) ? a.quantity : undefined;
    const value = isFiniteNumber(a.value) ? a.value : undefined;
    const costBasis = isFiniteNumber(a.costBasis) && a.costBasis > 0 ? a.costBasis : undefined;
    if (!(symbol && quantity !== undefined) && value === undefined) return [];
    return [{ id: str(a.id), name: str(a.name), category: a.category, currency: a.currency, symbol, quantity, value, costBasis, updatedAt: str(a.updatedAt, 30) }];
  });
  const alerts: PriceAlert[] = (Array.isArray(s.alerts) ? s.alerts : []).flatMap((a): PriceAlert[] => {
    const symbol = a && normalizeSymbol(a.symbol);
    if (!symbol || !["above", "below", "move"].includes(a.kind) || !isFiniteNumber(a.threshold) || a.threshold <= 0) return [];
    return [{ id: str(a.id) || symbol + a.kind, symbol, kind: a.kind, threshold: a.threshold, active: a.active !== false, createdAt: str(a.createdAt, 30), lastTriggeredAt: a.lastTriggeredAt ? str(a.lastTriggeredAt, 30) : undefined }];
  });
  const watchlist = Array.isArray(s.watchlist)
    ? [...new Set(s.watchlist.map(normalizeSymbol).filter((x): x is string => !!x))].slice(0, 12)
    : DEFAULT_STATE.watchlist;
  const interests = Array.isArray(s.interests)
    ? s.interests.map((t) => str(t, 40).trim()).filter((t) => t.length >= 3).slice(0, 8)
    : DEFAULT_STATE.interests;
  const history = (Array.isArray(s.history) ? s.history : [])
    .filter((h) => h && /^\d{4}-\d{2}-\d{2}$/.test(h.date) && isFiniteNumber(h.value) && isCurrency(h.currency))
    .slice(-730);
  const goals: Goal[] = (Array.isArray(s.goals) ? s.goals : []).flatMap((g): Goal[] => {
    if (!g || !str(g.id) || !str(g.name) || !isFiniteNumber(g.target) || g.target <= 0) return [];
    if (typeof g.deadline !== "string" || !/^\d{4}-\d{2}$/.test(g.deadline)) return [];
    const nonNeg = (n: unknown) => (isFiniteNumber(n) && n >= 0 ? n : 0);
    return [{ id: str(g.id), name: str(g.name), target: g.target, saved: nonNeg(g.saved), trackNetWorth: g.trackNetWorth === true, monthly: nonNeg(g.monthly), deadline: g.deadline, createdAt: str(g.createdAt, 30) }];
  }).slice(0, 20);
  const p = (s.profile && typeof s.profile === "object" ? s.profile : {}) as Partial<MoneyProfile>;
  const amount = (n: unknown) => (isFiniteNumber(n) && n >= 0 && n < 1e10 ? n : null);
  const profile: MoneyProfile = { income: amount(p.income), spending: amount(p.spending) };
  return {
    version: 1,
    baseCurrency: isCurrency(s.baseCurrency) ? s.baseCurrency : "USD",
    assets,
    watchlist,
    alerts,
    interests,
    history,
    goals,
    profile,
    privacy: s.privacy === true,
    // Existing users who already added data skip the first-run flow.
    onboarded: s.onboarded === true || assets.length > 0 || goals.length > 0,
  };
}

function read(): AppState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? sanitize(JSON.parse(raw)) : DEFAULT_STATE;
  } catch {
    state = DEFAULT_STATE;
  }
  return state;
}

export function update(fn: (s: AppState) => AppState): void {
  state = fn(read());
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or disabled — keep in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null; // another tab changed data
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_STATE);
}

const noop = () => () => {};
/** False during server render and hydration; true once local data is readable. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

export const actions = {
  setBaseCurrency: (c: string) => update((s) => ({ ...s, baseCurrency: c })),
  upsertAsset: (a: Asset) =>
    update((s) => ({ ...s, assets: s.assets.some((x) => x.id === a.id) ? s.assets.map((x) => (x.id === a.id ? a : x)) : [...s.assets, a] })),
  removeAsset: (id: string) => update((s) => ({ ...s, assets: s.assets.filter((a) => a.id !== id) })),
  toggleWatch: (symbol: string) =>
    update((s) => ({
      ...s,
      watchlist: s.watchlist.includes(symbol) ? s.watchlist.filter((x) => x !== symbol) : [...s.watchlist, symbol].slice(0, 12),
    })),
  addAlert: (a: PriceAlert) => update((s) => ({ ...s, alerts: [...s.alerts, a] })),
  patchAlert: (id: string, patch: Partial<PriceAlert>) =>
    update((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
  removeAlert: (id: string) => update((s) => ({ ...s, alerts: s.alerts.filter((a) => a.id !== id) })),
  setInterests: (interests: string[]) => update((s) => ({ ...s, interests })),
  recordSnapshot: (date: string, value: number, currency: string) =>
    update((s) => {
      const rest = s.history.filter((h) => !(h.date === date && h.currency === currency));
      return { ...s, history: [...rest, { date, value, currency }].sort((a, b) => a.date.localeCompare(b.date)).slice(-730) };
    }),
  upsertGoal: (g: Goal) =>
    update((s) => ({ ...s, goals: s.goals.some((x) => x.id === g.id) ? s.goals.map((x) => (x.id === g.id ? g : x)) : [...s.goals, g] })),
  setProfile: (p: Partial<MoneyProfile>) => update((s) => ({ ...s, profile: { ...s.profile, ...p } })),
  removeGoal: (id: string) => update((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) })),
  completeOnboarding: () => update((s) => ({ ...s, onboarded: true })),
  togglePrivacy: () => update((s) => ({ ...s, privacy: !s.privacy })),
  replaceAll: (next: unknown) => update(() => sanitize(next)),
  reset: () => update(() => DEFAULT_STATE),
  replay: () => update((s) => ({ ...s, onboarded: false })),
};
