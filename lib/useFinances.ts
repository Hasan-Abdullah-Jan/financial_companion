"use client";

import { useMemo } from "react";
import { portfolioXray, type Xray } from "./analytics";
import { computeHealth, type Health } from "./health";
import { usePortfolio } from "./hooks";
import { useAppState } from "./store";
import type { StressItem } from "./stress";
import { CATEGORY_LABEL } from "./types";
import { useNow } from "./useNow";
import { nativeValue, type NetWorth } from "./wealth";

const r0 = (n: number) => Math.round(n);

export interface Finances {
  nw: NetWorth;
  xray: Xray | null;
  health: Health | null; // null until the client knows today's date
  stressItems: StressItem[];
  cash: number;
  liquid: number;
  snapshot: Record<string, unknown> | null; // what the AI sees, only when the user opts in
  loading: boolean;
  demo: boolean;
}

/** Everything computed about the user's money, on this device. */
export function useFinances(): Finances {
  const s = useAppState();
  const now = useNow();
  const { nw, prices, rates, loading, demo } = usePortfolio();
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";

  const xray = useMemo(() => (s.assets.length ? portfolioXray(s.assets, nw, prices, rates) : null), [s.assets, nw, prices, rates]);
  const cash = nw.byCategory.find((c) => c.category === "cash")?.value ?? 0;
  const liquid = xray ? (xray.liquidPct / 100) * xray.assets : 0;

  const stressItems = useMemo<StressItem[]>(
    () =>
      s.assets.flatMap((a) => {
        const v = nw.perAsset[a.id];
        return v === null || v === undefined ? [] : [{ name: a.name, category: a.category, value: v, currency: nativeValue(a, prices)?.currency ?? a.currency }];
      }),
    [s.assets, nw, prices],
  );

  const health = useMemo(
    () => (today ? computeHealth({ xray, cash, profile: s.profile, goals: s.goals, netWorth: nw.total, today }) : null),
    [today, xray, cash, s.profile, s.goals, nw.total],
  );

  const snapshot = useMemo(() => {
    if (!s.assets.length && !s.goals.length && s.profile.income === null) return null;
    return {
      baseCurrency: nw.currency,
      pricesIncludeDemoData: demo,
      monthlyIncome: s.profile.income,
      monthlySpending: s.profile.spending,
      netWorth: r0(nw.total),
      assets: r0(nw.assets),
      debt: r0(nw.debt),
      unpricedHoldings: nw.unpriced,
      holdings: s.assets.map((a) => ({
        name: a.name,
        category: CATEGORY_LABEL[a.category],
        symbol: a.symbol,
        quantity: a.quantity,
        valueInBase: nw.perAsset[a.id] === null || nw.perAsset[a.id] === undefined ? null : r0(nw.perAsset[a.id]!),
        nativeCurrency: a.currency,
        unrealisedGainPct: nw.gains[a.id] ? Math.round(nw.gains[a.id].pct * 10) / 10 : undefined,
      })),
      xray: xray && {
        liquidPct: r0(xray.liquidPct),
        debtToAssetsPct: xray.debtToAssetsPct === null ? null : r0(xray.debtToAssetsPct),
        currencyExposure: xray.currencyExposure.map((c) => ({ currency: c.currency, sharePct: r0(c.share * 100) })),
        allocation: xray.categories.map((c) => ({ category: CATEGORY_LABEL[c.category], sharePct: r0(c.share * 100) })),
        topHolding: xray.topHolding && { name: xray.topHolding.name, sharePct: r0(xray.topHolding.share * 100) },
        unrealised: xray.unrealised && { gain: r0(xray.unrealised.gain), pct: Math.round(xray.unrealised.pct * 10) / 10 },
        observations: xray.flags,
      },
      healthScore: health && {
        score: health.score,
        level: health.level,
        pillars: health.pillars.map((p) => ({ pillar: p.label, score: p.score, detail: p.detail })),
        suggestedNextMoves: health.moves.slice(0, 4).map((m) => `${m.title}: ${m.why}`),
      },
      goals: s.goals.map((g) => ({ name: g.name, target: g.target, current: r0(g.trackNetWorth ? nw.total : g.saved), monthlyContribution: g.monthly, deadline: g.deadline })),
      watchlist: s.watchlist,
      alerts: s.alerts.map((a) => ({ symbol: a.symbol, kind: a.kind, threshold: a.threshold, active: a.active })),
    };
  }, [s, nw, xray, demo, health]);

  return { nw, xray, health, stressItems, cash, liquid, snapshot, loading, demo };
}
