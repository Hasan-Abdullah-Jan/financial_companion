import { describe, expect, it } from "vitest";
import type { Asset } from "@/lib/types";
import { computeNetWorth, convert, insights } from "@/lib/wealth";

const at = "2026-01-01";
const rates = { USD: 1, EUR: 0.9, PKR: 280 };

describe("convert", () => {
  it("is identity for same currency", () => expect(convert(5, "XYZ", "XYZ", {})).toBe(5));
  it("converts through USD", () => expect(convert(280, "PKR", "EUR", rates)).toBeCloseTo(0.9));
  it("returns null for unknown rates", () => expect(convert(1, "USD", "ABC", rates)).toBeNull());
});

describe("computeNetWorth", () => {
  const assets: Asset[] = [
    { id: "cash", name: "Cash", category: "cash", currency: "PKR", value: 280_000, updatedAt: at },
    { id: "aapl", name: "Apple", category: "stocks", currency: "USD", symbol: "AAPL", quantity: 10, updatedAt: at },
    { id: "loan", name: "Loan", category: "debt", currency: "USD", value: 500, updatedAt: at },
    { id: "nvda", name: "Nvidia", category: "stocks", currency: "USD", symbol: "NVDA", quantity: 1, updatedAt: at },
  ];
  const prices = { AAPL: { price: 200, currency: "USD" } };

  it("sums assets, subtracts debt and converts currencies", () => {
    const nw = computeNetWorth(assets, prices, rates, "USD");
    expect(nw.assets).toBeCloseTo(3000);
    expect(nw.debt).toBeCloseTo(500);
    expect(nw.total).toBeCloseTo(2500);
  });

  it("flags holdings without a live price instead of guessing", () => {
    const nw = computeNetWorth(assets, prices, rates, "USD");
    expect(nw.unpriced).toEqual(["nvda"]);
    expect(nw.perAsset.nvda).toBeNull();
  });

  it("computes allocation shares that sum to 1", () => {
    const nw = computeNetWorth(assets, prices, rates, "EUR");
    expect(nw.byCategory.reduce((s, c) => s + c.share, 0)).toBeCloseTo(1);
    expect(nw.byCategory[0].category).toBe("stocks");
  });

  it("excludes cross-currency holdings when FX is unavailable", () => {
    const nw = computeNetWorth(assets, prices, {}, "USD");
    expect(nw.unpriced).toContain("cash");
    expect(nw.total).toBeCloseTo(1500);
  });

  it("produces observations, not recommendations", () => {
    const nw = computeNetWorth([assets[1]], prices, rates, "USD");
    const notes = insights(nw);
    expect(notes.some((n) => n.includes("100%"))).toBe(true);
    expect(notes.join(" ")).not.toMatch(/\b(buy|sell)\b/i);
  });
});
