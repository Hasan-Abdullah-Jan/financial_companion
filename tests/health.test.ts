import { describe, expect, it } from "vitest";
import type { Xray } from "@/lib/analytics";
import { computeHealth, levelOf } from "@/lib/health";
import { applyShock, runway, SCENARIOS } from "@/lib/stress";

const xray = (o: Partial<Xray> = {}): Xray => ({
  currency: "USD", netWorth: 100_000, assets: 120_000, debt: 20_000, debtToAssetsPct: 16.7, liquidPct: 40,
  currencyExposure: [{ currency: "USD", value: 120_000, share: 1 }], categories: [], topHolding: { name: "Fund", share: 0.3 },
  holdings: 4, unrealised: null, emergencyMonths: null, flags: [], ...o,
});
const today = "2026-12-19";

describe("computeHealth", () => {
  it("leaves out pillars without data instead of guessing", () => {
    const h = computeHealth({ xray: xray(), cash: 10_000, profile: { income: null, spending: null }, goals: [], netWorth: 100_000, today });
    expect(h.pillars.find((p) => p.id === "safety")?.score).toBeNull();
    expect(h.pillars.find((p) => p.id === "saving")?.score).toBeNull();
    expect(h.score).not.toBeNull();
    expect(h.moves[0].id).toBe("profile");
  });

  it("scores a strong profile highly", () => {
    const h = computeHealth({ xray: xray(), cash: 30_000, profile: { income: 6000, spending: 4000 }, goals: [], netWorth: 100_000, today });
    expect(h.pillars.find((p) => p.id === "safety")?.score).toBe(100);
    expect(h.pillars.find((p) => p.id === "saving")?.score).toBe(100);
    expect(h.score).toBeGreaterThanOrEqual(80);
    expect(h.level).toBe("Strong");
  });

  it("suggests a pre-filled emergency-fund goal when the safety net is short", () => {
    const h = computeHealth({ xray: xray(), cash: 4000, profile: { income: 5000, spending: 4000 }, goals: [], netWorth: 100_000, today });
    const mv = h.moves.find((m) => m.id === "safety")!;
    expect(mv.cta.kind).toBe("goal");
    if (mv.cta.kind === "goal") {
      expect(mv.cta.goal.target).toBe(24_000);
      expect(mv.cta.goal.monthly).toBeLessThanOrEqual(1000);
    }
    expect(mv.points).toBeGreaterThan(0);
  });

  it("needs at least two measurable pillars for a score", () => {
    const h = computeHealth({ xray: null, cash: 0, profile: { income: null, spending: null }, goals: [], netWorth: 0, today });
    expect(h.score).toBeNull();
    expect(h.moves[0].id).toBe("assets");
  });

  it("maps levels", () => {
    expect([levelOf(20), levelOf(50), levelOf(70), levelOf(90)]).toEqual(["Fragile", "Building", "Solid", "Strong"]);
  });
});

describe("stress test", () => {
  const items = [
    { name: "Shares", category: "stocks" as const, value: 50_000, currency: "USD" },
    { name: "BTC", category: "crypto" as const, value: 10_000, currency: "USD" },
    { name: "Euro savings", category: "cash" as const, value: 20_000, currency: "EUR" },
    { name: "Loan", category: "debt" as const, value: 30_000, currency: "USD" },
  ];
  it("applies category shocks and keeps debt fixed", () => {
    const r = applyShock(items, SCENARIOS[0].shock, "USD");
    expect(r.before).toBe(50_000);
    expect(r.after).toBeCloseTo(50_000 - 25_000 - 7_000, 6);
    expect(r.hits[0].name).toBe("Shares");
  });
  it("revalues foreign holdings when the base currency falls", () => {
    const r = applyShock(items, { fx: -0.2 }, "USD");
    expect(r.change).toBeCloseTo(5_000, 6);
  });
  it("computes runway", () => {
    expect(runway(12_000, 30_000, 3_000)).toEqual({ cashMonths: 4, liquidMonths: 10 });
    expect(runway(1, 1, null)).toBeNull();
  });
});
