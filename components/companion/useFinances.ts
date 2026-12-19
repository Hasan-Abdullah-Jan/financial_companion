"use client";

import { useMemo } from "react";
import { portfolioXray, type Xray } from "@/lib/analytics";
import { usePortfolio } from "@/lib/hooks";
import { useAppState } from "@/lib/store";
import { CATEGORY_LABEL } from "@/lib/types";

const r0 = (n: number) => Math.round(n);

/**
 * The user's finances as computed on this device: an X-ray for the Quick tools and a
 * compact snapshot the AI may read — only when the user switches “Use my finances” on.
 * No account numbers or notes, just names, categories and amounts.
 */
export function useFinances(): { xray: Xray | null; snapshot: Record<string, unknown> | null; loading: boolean; demo: boolean } {
  const s = useAppState();
  const { nw, prices, rates, loading, demo } = usePortfolio();
  const xray = useMemo(() => (s.assets.length ? portfolioXray(s.assets, nw, prices, rates) : null), [s.assets, nw, prices, rates]);

  const snapshot = useMemo(() => {
    if (!s.assets.length && !s.goals.length && !s.watchlist.length) return null;
    const ccy = nw.currency;
    return {
      baseCurrency: ccy,
      pricesIncludeDemoData: demo,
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
      goals: s.goals.map((g) => ({
        name: g.name,
        target: g.target,
        current: r0(g.trackNetWorth ? nw.total : g.saved),
        monthlyContribution: g.monthly,
        deadline: g.deadline,
      })),
      watchlist: s.watchlist,
      alerts: s.alerts.map((a) => ({ symbol: a.symbol, kind: a.kind, threshold: a.threshold, active: a.active })),
    };
  }, [s, nw, xray, demo]);

  return { xray, snapshot, loading, demo };
}
