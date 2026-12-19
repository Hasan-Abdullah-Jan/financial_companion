import { describe, expect, it } from "vitest";
import { portfolioXray, seriesStats } from "@/lib/analytics";
import type { Asset } from "@/lib/types";
import { computeNetWorth } from "@/lib/wealth";

const day = (i: number) => new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);

describe("seriesStats", () => {
  it("computes return, drawdown and range", () => {
    const s = seriesStats([100, 120, 90, 110].map((c, i) => ({ t: day(i), c })))!;
    expect(s.returnPct).toBeCloseTo(10);
    expect(s.maxDrawdownPct).toBeCloseTo(-25);
    expect(s.high).toBe(120);
    expect(s.fromHighPct).toBeCloseTo((110 / 120 - 1) * 100);
    expect(s.annualizedReturnPct).toBeNull();
  });
  it("has zero volatility for a constant-growth series and annualises long periods", () => {
    const pts = Array.from({ length: 400 }, (_, i) => ({ t: day(i), c: 100 * Math.pow(1.001, i) }));
    const s = seriesStats(pts)!;
    expect(s.volatilityPct).toBeCloseTo(0, 6);
    expect(s.annualizedReturnPct).toBeGreaterThan(40);
  });
  it("rejects too-short series", () => expect(seriesStats([{ t: day(0), c: 1 }])).toBeNull());
});

describe("portfolioXray", () => {
  const assets: Asset[] = [
    { id: "h", name: "Flat", category: "property", currency: "AED", value: 734_500, updatedAt: "" },
    { id: "c", name: "Cash", category: "cash", currency: "USD", value: 10_000, updatedAt: "" },
    { id: "b", name: "BTC", category: "crypto", currency: "USD", symbol: "BTC/USD", quantity: 1, updatedAt: "" },
    { id: "d", name: "Loan", category: "debt", currency: "USD", value: 50_000, updatedAt: "" },
  ];
  const rates = { USD: 1, AED: 3.6725 };
  const prices = { "BTC/USD": { price: 40_000, currency: "USD" } };
  const nw = computeNetWorth(assets, prices, rates, "USD");

  it("measures liquidity, currency exposure, concentration and debt", () => {
    const x = portfolioXray(assets, nw, prices, rates, 2_000);
    expect(nw.assets).toBeCloseTo(250_000);
    expect(x.liquidPct).toBeCloseTo(20);
    expect(x.currencyExposure[0]).toMatchObject({ currency: "AED" });
    expect(x.currencyExposure[0].share).toBeCloseTo(0.8);
    expect(x.topHolding).toMatchObject({ name: "Flat" });
    expect(x.debtToAssetsPct).toBeCloseTo(20);
    expect(x.emergencyMonths).toBeCloseTo(5);
    expect(x.flags.join(" ")).toMatch(/80%.*Flat|Flat.*80%/);
    expect(x.flags.join(" ")).toMatch(/other than USD/);
  });
});
