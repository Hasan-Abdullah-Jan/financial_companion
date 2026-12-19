import { describe, expect, it } from "vitest";
import { buildBrief } from "@/lib/brief";
import { addMonths, futureValue, monthsToGoal, monthsUntil, projectionSeries, requiredMonthly } from "@/lib/planning";
import type { Quote } from "@/lib/types";
import { computeNetWorth } from "@/lib/wealth";

describe("planning math", () => {
  it("compounds correctly", () => {
    expect(futureValue(1000, 0, 0.06, 12)).toBeCloseTo(1060, 6);
    expect(futureValue(0, 100, 0, 12)).toBe(1200);
    expect(futureValue(500, 50, 0.05, 0)).toBe(500);
  });
  it("finds time to goal and required saving consistently", () => {
    const m = monthsToGoal(1000, 200, 0.04, 20000)!;
    expect(futureValue(1000, 200, 0.04, m)).toBeGreaterThanOrEqual(20000);
    expect(futureValue(1000, 200, 0.04, m - 1)).toBeLessThan(20000);
    const need = requiredMonthly(1000, 0.04, 20000, 60);
    expect(futureValue(1000, need, 0.04, 60)).toBeCloseTo(20000, 4);
    expect(requiredMonthly(50000, 0.04, 20000, 60)).toBe(0);
    expect(monthsToGoal(0, 0, 0.04, 100)).toBeNull();
    expect(monthsToGoal(500, 0, 0, 100)).toBe(0);
  });
  it("handles calendar months", () => {
    expect(monthsUntil("2026-12-18", "2027-06")).toBe(6);
    expect(addMonths("2026-12-18", 1)).toBe("2027-01");
    expect(addMonths("2026-01-05", 23)).toBe("2027-12");
  });
  it("builds a yearly series with growing scenarios", () => {
    const s = projectionSeries(1000, 100, 10);
    expect(s).toHaveLength(11);
    expect(s[10].contributed).toBe(13000);
    expect(s[10].values[0]).toBeLessThan(s[10].values[2]);
  });
});

describe("gains", () => {
  it("computes unrealised gain from cost basis", () => {
    const nw = computeNetWorth(
      [{ id: "a", name: "A", category: "stocks", currency: "USD", symbol: "AAPL", quantity: 10, costBasis: 1500, updatedAt: "" }],
      { AAPL: { price: 200, currency: "USD" } },
      { USD: 1 },
      "USD",
    );
    expect(nw.gains.a.gain).toBeCloseTo(500);
    expect(nw.gains.a.pct).toBeCloseTo(33.333, 2);
    expect(nw.totalGain?.cost).toBe(1500);
  });
});

describe("daily brief", () => {
  const q = (symbol: string, price: number, changePct: number): Quote => ({ symbol, name: symbol, currency: "USD", price, change: 0, changePct, previousClose: price, asOf: "", demo: false, source: "test" });
  it("summarises facts without advice", () => {
    const nw = computeNetWorth([{ id: "c", name: "Cash", category: "cash", currency: "USD", value: 1100, updatedAt: "" }], {}, { USD: 1 }, "USD");
    const items = buildBrief({
      today: "2026-12-18",
      nw,
      hasAssets: true,
      history: [{ date: "2026-12-17", value: 1000, currency: "USD" }, { date: "2026-12-18", value: 1100, currency: "USD" }],
      watchlist: ["AAPL", "TSLA"],
      quotes: { AAPL: q("AAPL", 198, 1), TSLA: q("TSLA", 250, -4) },
      alerts: [{ id: "1", symbol: "AAPL", kind: "above", threshold: 200, active: true, createdAt: "" }],
      goals: [{ id: "g", name: "Trip", target: 2000, saved: 1000, trackNetWorth: false, monthly: 500, deadline: "2027-03", createdAt: "" }],
    });
    const text = items.map((i) => i.text).join(" | ");
    expect(text).toContain("+10.00% since 2026-12-17");
    expect(text).toContain("1 of 2 watchlist assets are up");
    expect(text).toContain("Biggest move: TSLA");
    expect(text).toContain("AAPL rises above 200: 1.0% away");
    expect(text).toContain("“Trip” is 50% funded and on track");
    expect(text).not.toMatch(/\b(buy|sell|should)\b/i);
  });
});
