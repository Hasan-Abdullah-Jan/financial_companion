/**
 * Illustrative projections in today's money, using real (after-inflation) returns.
 * Educational only: returns are never guaranteed.
 */
export const SCENARIOS = [
  { id: "cautious", label: "Cautious", rate: 0.02, color: "#5b8def" },
  { id: "balanced", label: "Balanced", rate: 0.04, color: "#3ddc97" },
  { id: "optimistic", label: "Optimistic", rate: 0.06, color: "#f5c451" },
] as const;

const monthly = (annual: number) => Math.pow(1 + annual, 1 / 12) - 1;

/** Value after `months` with monthly contributions at the end of each month. */
export function futureValue(start: number, perMonth: number, annualRate: number, months: number): number {
  const r = monthly(annualRate);
  if (months <= 0) return start;
  if (r === 0) return start + perMonth * months;
  const g = Math.pow(1 + r, months);
  return start * g + perMonth * ((g - 1) / r);
}

/** Months until `target` is reached, or null if not within 100 years. */
export function monthsToGoal(start: number, perMonth: number, annualRate: number, target: number): number | null {
  if (start >= target) return 0;
  const r = monthly(annualRate);
  let v = start;
  for (let m = 1; m <= 1200; m++) {
    v = v * (1 + r) + perMonth;
    if (v >= target) return m;
  }
  return null;
}

/** Monthly saving needed to reach `target` in `months` (0 if already on track). */
export function requiredMonthly(start: number, annualRate: number, target: number, months: number): number {
  if (months <= 0) return Math.max(0, target - start);
  const r = monthly(annualRate);
  const g = Math.pow(1 + r, months);
  const gap = target - start * g;
  if (gap <= 0) return 0;
  return r === 0 ? gap / months : (gap * r) / (g - 1);
}

/** Yearly points for charting: contributions only plus each scenario. */
export function projectionSeries(start: number, perMonth: number, years: number) {
  const out: { year: number; contributed: number; values: number[] }[] = [];
  for (let y = 0; y <= years; y++) {
    out.push({ year: y, contributed: start + perMonth * 12 * y, values: SCENARIOS.map((s) => futureValue(start, perMonth, s.rate, y * 12)) });
  }
  return out;
}

/** Whole months from `from` (YYYY-MM-DD) to the start of `deadline` (YYYY-MM). */
export function monthsUntil(from: string, deadline: string): number {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = deadline.split("-").map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

export function addMonths(from: string, months: number): string {
  const [y, m] = from.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}
