import { alertLabel } from "./alerts";
import { money, pct } from "./format";
import { futureValue, monthsUntil } from "./planning";
import type { Goal, NetWorthSnapshot, PriceAlert, Quote } from "./types";
import type { NetWorth } from "./wealth";

export interface BriefItem {
  tone: "up" | "down" | "neutral";
  text: string;
  sensitive?: boolean; // contains personal amounts
}

/**
 * A deterministic 30-second summary of the user's day. Facts only — no
 * predictions or recommendations — so it works without the AI and never drifts.
 */
export function buildBrief(input: {
  today: string; // YYYY-MM-DD
  nw: NetWorth;
  hasAssets: boolean;
  history: NetWorthSnapshot[];
  watchlist: string[];
  quotes: Record<string, Quote>;
  alerts: PriceAlert[];
  goals: Goal[];
}): BriefItem[] {
  const { today, nw, quotes } = input;
  const items: BriefItem[] = [];

  // 1. Net worth vs the most recent earlier day.
  if (input.hasAssets && !nw.unpriced.length) {
    const prev = [...input.history].reverse().find((h) => h.date < today && h.currency === nw.currency);
    if (prev && prev.value !== 0) {
      const d = ((nw.total - prev.value) / Math.abs(prev.value)) * 100;
      items.push({
        tone: d > 0 ? "up" : d < 0 ? "down" : "neutral",
        text: `Net worth is ${money(nw.total, nw.currency)}, ${pct(d)} since ${prev.date}.`,
        sensitive: true,
      });
    } else {
      items.push({ tone: "neutral", text: `Net worth is ${money(nw.total, nw.currency)}. Tomorrow you'll see how it changed.`, sensitive: true });
    }
  }

  // 2. Watchlist breadth and biggest mover.
  const qs = input.watchlist.map((s) => quotes[s]).filter((q): q is Quote => !!q);
  if (qs.length) {
    const up = qs.filter((q) => q.changePct > 0).length;
    const top = [...qs].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))[0];
    items.push({
      tone: up > qs.length / 2 ? "up" : up < qs.length / 2 ? "down" : "neutral",
      text: `${up} of ${qs.length} watchlist assets are up today. Biggest move: ${top.symbol} ${pct(top.changePct)}.`,
    });
  }

  // 3. Alerts close to firing (within 2% of the threshold).
  for (const a of input.alerts) {
    const q = quotes[a.symbol];
    if (!a.active || !q || a.kind === "move") continue;
    const gap = a.kind === "above" ? (a.threshold - q.price) / q.price : (q.price - a.threshold) / q.price;
    if (gap > 0 && gap <= 0.02) items.push({ tone: "neutral", text: `${alertLabel(a)}: ${(gap * 100).toFixed(1)}% away.` });
  }

  // 4. Goal with the nearest deadline: on track at the balanced 4% real return?
  const goal = [...input.goals].sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
  if (goal) {
    const current = goal.trackNetWorth ? Math.max(0, nw.total) : goal.saved;
    const months = monthsUntil(today, goal.deadline);
    const projected = futureValue(current, goal.monthly, 0.04, Math.max(0, months));
    const onTrack = projected >= goal.target;
    items.push({
      tone: onTrack ? "up" : "down",
      text: `“${goal.name}” is ${Math.min(100, Math.round((current / goal.target) * 100))}% funded and ${onTrack ? "on track" : "behind plan"} for its deadline.`,
    });
  }

  return items.slice(0, 5);
}
