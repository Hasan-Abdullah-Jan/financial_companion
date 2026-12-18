import { describe, expect, it } from "vitest";
import { demoQuote, demoSeries } from "@/lib/demo";
import { LIMITS, parseChatInput } from "@/lib/guardrails";
import { buildQuery } from "@/lib/newsQuery";
import { DEFAULT_STATE, sanitize } from "@/lib/store";
import { normalizeSymbol, num, parseSymbolList } from "@/lib/validate";

describe("symbols", () => {
  it("accepts global formats and rejects injection", () => {
    expect(normalizeSymbol(" aapl ")).toBe("AAPL");
    expect(normalizeSymbol("xau/usd")).toBe("XAU/USD");
    expect(normalizeSymbol("RELIANCE:NSE")).toBe("RELIANCE:NSE");
    expect(normalizeSymbol("AAPL&apikey=x")).toBeNull();
    expect(normalizeSymbol("")).toBeNull();
  });
  it("dedupes and caps symbol lists", () => {
    expect(parseSymbolList("aapl,AAPL,msft,bad sym,nvda", 2)).toEqual(["AAPL", "MSFT"]);
  });
  it("parses provider numbers safely", () => {
    expect(num("1.5")).toBe(1.5);
    expect(num(".")).toBeNull();
    expect(num("")).toBeNull();
  });
});

describe("chat input", () => {
  it("accepts a valid conversation", () => {
    const r = parseChatInput({ messages: [{ role: "user", content: " hi " }], context: "x" });
    expect(r).toEqual({ messages: [{ role: "user", content: "hi" }], context: "x" });
  });
  it("rejects malformed, oversized or system-role input", () => {
    expect(parseChatInput(null)).toHaveProperty("error");
    expect(parseChatInput({ messages: [{ role: "system", content: "x" }] })).toHaveProperty("error");
    expect(parseChatInput({ messages: [{ role: "user", content: "x".repeat(LIMITS.chars + 1) }] })).toHaveProperty("error");
    expect(parseChatInput({ messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] })).toHaveProperty("error");
  });
});

describe("news query", () => {
  it("quotes phrases and drops short terms", () => {
    expect(buildQuery(["stock market", "AI", "gold"])).toBe('("stock market" OR gold) sourcelang:english');
    expect(buildQuery(["ab"])).toBeNull();
  });
});

describe("store sanitize", () => {
  it("drops invalid records from untrusted imports", () => {
    const s = sanitize({
      baseCurrency: "eur",
      assets: [
        { id: "1", name: "ok", category: "cash", currency: "USD", value: 5 },
        { id: "2", name: "bad cat", category: "yacht", currency: "USD", value: 5 },
        { id: "3", name: "no value", category: "cash", currency: "USD" },
      ],
      alerts: [{ id: "a", symbol: "aapl", kind: "above", threshold: -1 }],
    });
    expect(s.baseCurrency).toBe("USD");
    expect(s.assets.map((a) => a.id)).toEqual(["1"]);
    expect(s.alerts).toEqual([]);
    expect(s.watchlist).toEqual(DEFAULT_STATE.watchlist);
  });
});

describe("demo data", () => {
  it("is deterministic and flagged", () => {
    const a = demoQuote("AAPL", "2026-12-18");
    expect(a).toEqual(demoQuote("AAPL", "2026-12-18"));
    expect(a.demo).toBe(true);
    expect(demoSeries("SPY", 22, "2026-12-18")).toHaveLength(22);
  });
});

describe("news topics from names", () => {
  it("strips corporate suffixes and skips funds", async () => {
    const { newsTopic } = await import("@/lib/newsQuery");
    expect(newsTopic("Apple Inc.")).toBe("Apple");
    expect(newsTopic("Alphabet Inc. Class A")).toBe("Alphabet");
    expect(newsTopic("SPDR S&P 500 ETF")).toBeNull();
    expect(newsTopic("Gold Spot")).toBeNull();
    expect(newsTopic(undefined)).toBeNull();
  });
});

describe("money format", () => {
  it("formats compact and standard values", async () => {
    const { money } = await import("@/lib/format");
    expect(money(95000, "USD", true)).toBe("$95,000");
    expect(money(216400, "USD", true)).toBe("$216.4K");
    expect(money(1234.5, "EUR")).toBe("€1,234.50");
  });
});
