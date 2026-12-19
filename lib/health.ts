import type { Xray } from "./analytics";
import { money } from "./format";
import { addMonths, futureValue, monthsUntil, requiredMonthly } from "./planning";
import type { Goal, MoneyProfile } from "./types";

/**
 * Financial Health Score: six transparent pillars, each 0–100, from rules of thumb
 * used in personal-finance education. Pillars without data are left out, never guessed.
 */
export type PillarId = "safety" | "saving" | "debt" | "spread" | "liquidity" | "goals";

export interface Pillar {
  id: PillarId;
  label: string;
  weight: number;
  score: number | null; // null = not enough data
  detail: string;
}

export type MoveCta =
  | { kind: "profile" }
  | { kind: "link"; href: string; label: string }
  | { kind: "ask"; q: string }
  | { kind: "goal"; goal: Pick<Goal, "name" | "target" | "monthly" | "deadline"> };

export interface Move {
  id: string;
  title: string;
  why: string;
  points: number; // score points available if fully fixed
  cta: MoveCta;
}

export interface Health {
  score: number | null;
  level: "Fragile" | "Building" | "Solid" | "Strong" | null;
  pillars: Pillar[];
  moves: Move[];
}

const BALANCED = 0.04;
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
/** Linear 0→100 between `bad` and `good` (works in either direction). */
const scale = (v: number, bad: number, good: number) => clamp(((v - bad) / (good - bad)) * 100);

export function levelOf(score: number): Health["level"] {
  return score >= 80 ? "Strong" : score >= 60 ? "Solid" : score >= 40 ? "Building" : "Fragile";
}

export interface HealthInput {
  xray: Xray | null;
  cash: number; // cash & savings in base currency
  profile: MoneyProfile;
  goals: Goal[];
  netWorth: number;
  today: string; // YYYY-MM-DD
}

export function computeHealth({ xray, cash, profile, goals, netWorth, today }: HealthInput): Health {
  const ccy = xray?.currency ?? "USD";
  const m = (n: number) => money(n, ccy, true);
  const { income, spending } = profile;
  const surplus = income !== null && spending !== null ? income - spending : null;
  const hasAssets = !!xray && xray.assets > 0;
  const pillars: Pillar[] = [];
  const moves: Move[] = [];

  // 1. Safety net: months of spending covered by cash.
  if (spending && spending > 0) {
    const months = cash / spending;
    pillars.push({ id: "safety", label: "Safety net", weight: 25, score: scale(months, 0, 6), detail: `Cash covers ${months.toFixed(1)} months of spending (aim for 6).` });
    if (months < 6) {
      const gap = 6 * spending - cash;
      const per = surplus && surplus > 0 ? Math.min(surplus, Math.max(50, gap / 12)) : Math.max(50, gap / 24);
      const monthsNeeded = Math.max(1, Math.ceil(gap / per));
      moves.push({
        id: "safety",
        title: "Build a 6-month safety net",
        why: `You're ${m(gap)} short. Setting aside ${m(per)}/month gets you there in about ${monthsNeeded} months.`,
        points: 0,
        cta: { kind: "goal", goal: { name: "Emergency fund", target: Math.round(6 * spending), monthly: Math.round(per), deadline: addMonths(today, monthsNeeded) } },
      });
    }
  } else pillars.push({ id: "safety", label: "Safety net", weight: 25, score: null, detail: "Add your monthly spending to measure this." });

  // 2. Savings rate.
  if (income && income > 0 && spending !== null) {
    const rate = ((income - spending) / income) * 100;
    pillars.push({ id: "saving", label: "Savings rate", weight: 20, score: scale(rate, 0, 20), detail: `You keep ${Math.round(rate)}% of what you earn (aim for 20%).` });
    if (rate < 20) {
      const extra = 0.2 * income - (income - spending);
      moves.push({
        id: "saving",
        title: "Lift your savings rate to 20%",
        why: `Freeing ${m(extra)} a month would do it. Small, automatic transfers on payday work best.`,
        points: 0,
        cta: { kind: "ask", q: `I earn ${money(income, ccy)} and spend ${money(spending, ccy)} a month. Give me a practical plan to free up ${money(extra, ccy)} a month, biggest wins first. Use my finances.` },
      });
    }
  } else pillars.push({ id: "saving", label: "Savings rate", weight: 20, score: null, detail: "Add your monthly income and spending to measure this." });

  // 3. Debt load.
  if (hasAssets) {
    const ratio = xray!.debtToAssetsPct ?? 0;
    pillars.push({ id: "debt", label: "Debt load", weight: 20, score: xray!.debt === 0 ? 100 : scale(ratio, 80, 20), detail: xray!.debt === 0 ? "No debt recorded." : `Debt is ${Math.round(ratio)}% of assets (healthy: under 20–40%).` });
    if (ratio > 20) {
      moves.push({
        id: "debt",
        title: ratio > 40 ? "Bring debt below 40% of assets" : "Keep chipping away at debt",
        why: `You owe ${m(xray!.debt)}, ${Math.round(ratio)}% of what you own. Paying high-interest debt first is a guaranteed return.`,
        points: 0,
        cta: { kind: "ask", q: "Help me make a debt pay-down plan: which to pay first (avalanche vs snowball), and how much faster I'd be debt-free with an extra amount each month. Use my finances." },
      });
    }

    // 4. Spread: concentration in a single holding.
    const top = xray!.topHolding;
    if (top && xray!.holdings > 1) {
      pillars.push({ id: "spread", label: "Diversification", weight: 15, score: scale(top.share * 100, 90, 30), detail: `Largest holding, ${top.name}, is ${Math.round(top.share * 100)}% of assets.` });
      if (top.share > 0.4) {
        moves.push({
          id: "spread",
          title: `See what a shock to ${top.name} would do`,
          why: `${Math.round(top.share * 100)}% of everything you own rides on one holding. Run the stress test to see your downside.`,
          points: 0,
          cta: { kind: "link", href: "/wealth#stress", label: "Run stress test" },
        });
      }
    } else if (top) {
      pillars.push({ id: "spread", label: "Diversification", weight: 15, score: 10, detail: "Everything is in a single holding." });
    }

    // 5. Liquidity.
    pillars.push({ id: "liquidity", label: "Liquidity", weight: 10, score: scale(xray!.liquidPct, 0, 30), detail: `${Math.round(xray!.liquidPct)}% of assets could be sold within days (aim for 30%+).` });
  }

  // 6. Goals on track.
  const live = goals.filter((g) => (g.trackNetWorth ? netWorth : g.saved) < g.target);
  if (goals.length) {
    const status = live.map((g) => {
      const current = g.trackNetWorth ? netWorth : g.saved;
      const left = Math.max(0, monthsUntil(today, g.deadline));
      return { g, current, left, ok: futureValue(current, g.monthly, BALANCED, left) >= g.target };
    });
    const onTrack = goals.length - status.filter((s) => !s.ok).length;
    pillars.push({ id: "goals", label: "Goals on track", weight: 10, score: clamp((onTrack / goals.length) * 100), detail: `${onTrack} of ${goals.length} goal${goals.length > 1 ? "s" : ""} on track or reached.` });
    const worst = status.filter((s) => !s.ok).sort((a, b) => a.left - b.left)[0];
    if (worst) {
      const need = requiredMonthly(worst.current, BALANCED, worst.g.target, Math.max(1, worst.left));
      moves.push({
        id: "goals",
        title: `Get “${worst.g.name}” back on track`,
        why: `Saving ${m(need)}/month instead of ${m(worst.g.monthly)} reaches it on time, or move the date.`,
        points: 0,
        cta: { kind: "link", href: "/goals", label: "Adjust goal" },
      });
    }
  } else {
    pillars.push({ id: "goals", label: "Goals on track", weight: 10, score: null, detail: "Set a goal to track this." });
  }

  // Score over the pillars we can measure; at least two, so one number never dominates.
  const known = pillars.filter((p) => p.score !== null);
  const totalW = known.reduce((s, p) => s + p.weight, 0);
  const score = known.length >= 2 ? Math.round(known.reduce((s, p) => s + p.score! * p.weight, 0) / totalW) : null;

  // Points a move could add, if its pillar went to 100.
  for (const mv of moves) {
    const p = pillars.find((x) => x.id === mv.id);
    mv.points = p && p.score !== null && totalW ? Math.max(1, Math.round(((100 - p.score) * p.weight) / totalW)) : 0;
  }
  moves.sort((a, b) => b.points - a.points);

  // Missing data comes first: it unlocks the most insight.
  if (income === null || spending === null) {
    moves.unshift({ id: "profile", title: "Add your monthly income and spending", why: "Two numbers unlock your safety net and savings rate, the two biggest parts of the score.", points: 0, cta: { kind: "profile" } });
  }
  if (!hasAssets) {
    moves.unshift({ id: "assets", title: "Add what you own and owe", why: "Rough totals are fine. Cash, investments, property, gold, crypto, debt, in any currency.", points: 0, cta: { kind: "link", href: "/wealth", label: "Add holdings" } });
  }
  if (!goals.length) {
    moves.push({ id: "first-goal", title: "Set your first goal", why: "A target and a date turn saving into a plan, and show you exactly when you'll get there.", points: 0, cta: { kind: "link", href: "/goals", label: "Create a goal" } });
  }

  return { score, level: score === null ? null : levelOf(score), pillars, moves };
}
