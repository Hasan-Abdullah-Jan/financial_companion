import type { PriceAlert, Quote } from "./types";

export const ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000;

export function alertLabel(a: Pick<PriceAlert, "symbol" | "kind" | "threshold">): string {
  if (a.kind === "above") return `${a.symbol} rises above ${a.threshold}`;
  if (a.kind === "below") return `${a.symbol} falls below ${a.threshold}`;
  return `${a.symbol} moves ±${a.threshold}% in a day`;
}

export function isHit(a: PriceAlert, q: Quote): boolean {
  if (a.kind === "above") return q.price >= a.threshold;
  if (a.kind === "below") return q.price <= a.threshold;
  return Math.abs(q.changePct) >= a.threshold;
}

/** Returns alerts that fire now: active, condition met, outside cooldown. */
export function evaluateAlerts(alerts: PriceAlert[], quotes: Record<string, Quote>, now: number): PriceAlert[] {
  return alerts.filter((a) => {
    if (!a.active) return false;
    const q = quotes[a.symbol];
    if (!q || !isHit(a, q)) return false;
    const last = a.lastTriggeredAt ? Date.parse(a.lastTriggeredAt) : 0;
    return now - last >= ALERT_COOLDOWN_MS;
  });
}
