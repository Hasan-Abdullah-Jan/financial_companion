import { describe, expect, it } from "vitest";
import { ALERT_COOLDOWN_MS, evaluateAlerts } from "@/lib/alerts";
import type { PriceAlert, Quote } from "@/lib/types";

const q = (price: number, changePct: number): Quote => ({ symbol: "AAPL", name: "", currency: "USD", price, change: 0, changePct, previousClose: price, asOf: "", demo: false, source: "test" });
const alert = (p: Partial<PriceAlert>): PriceAlert => ({ id: "1", symbol: "AAPL", kind: "above", threshold: 100, active: true, createdAt: "", ...p });
const now = Date.parse("2026-06-01T12:00:00Z");

describe("evaluateAlerts", () => {
  it("fires above/below/move conditions", () => {
    expect(evaluateAlerts([alert({ kind: "above", threshold: 100 })], { AAPL: q(101, 0) }, now)).toHaveLength(1);
    expect(evaluateAlerts([alert({ kind: "below", threshold: 100 })], { AAPL: q(101, 0) }, now)).toHaveLength(0);
    expect(evaluateAlerts([alert({ kind: "move", threshold: 3 })], { AAPL: q(1, -3.5) }, now)).toHaveLength(1);
  });
  it("respects pause, missing quotes and cooldown", () => {
    expect(evaluateAlerts([alert({ active: false })], { AAPL: q(200, 0) }, now)).toHaveLength(0);
    expect(evaluateAlerts([alert({})], {}, now)).toHaveLength(0);
    const recent = new Date(now - ALERT_COOLDOWN_MS + 1000).toISOString();
    expect(evaluateAlerts([alert({ lastTriggeredAt: recent })], { AAPL: q(200, 0) }, now)).toHaveLength(0);
    const old = new Date(now - ALERT_COOLDOWN_MS - 1000).toISOString();
    expect(evaluateAlerts([alert({ lastTriggeredAt: old })], { AAPL: q(200, 0) }, now)).toHaveLength(1);
  });
});
