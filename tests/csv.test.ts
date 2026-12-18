import { describe, expect, it } from "vitest";
import { CSV_TEMPLATE, assetsFromCsv, parseAmount, parseCsv } from "@/lib/csv";

let n = 0;
const id = () => `id${++n}`;

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, CRLF and semicolons", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n')).toEqual([["a", "b"], ["x, y", 'say "hi"']]);
    expect(parseCsv("name;value\nCash;1.234,50")).toEqual([["name", "value"], ["Cash", "1.234,50"]]);
    expect(parseCsv("\uFEFFa\n\n\nb")).toEqual([["a"], ["b"]]);
  });
});

describe("parseAmount", () => {
  it("reads common number formats", () => {
    expect(parseAmount("$1,234.50")).toBe(1234.5);
    expect(parseAmount("1.234,50")).toBe(1234.5);
    expect(parseAmount("1,234")).toBe(1234);
    expect(parseAmount("12,5")).toBe(12.5);
    expect(parseAmount("abc")).toBeNull();
  });
});

describe("assetsFromCsv", () => {
  it("imports the template cleanly", () => {
    const r = assetsFromCsv(CSV_TEMPLATE, "USD", "2026-12-18", id);
    expect(r.errors).toEqual([]);
    expect(r.assets).toHaveLength(5);
    expect(r.assets[1]).toMatchObject({ symbol: "AAPL", quantity: 25, costBasis: 4200, category: "stocks" });
    expect(r.assets[3]).toMatchObject({ currency: "AED", value: 650000, category: "property" });
  });
  it("maps header and category aliases and reports bad lines", () => {
    const csv = "Holding,Type,Amount,Ticker,Qty\nSavings,bank,500,,\nLoan,mortgage,90000,,\nBad,yacht,1,,\nNoValue,stock,,,\nWeird,stock,,AA PL!,3";
    const r = assetsFromCsv(csv, "EUR", "", id);
    expect(r.assets.map((a) => [a.name, a.category, a.currency])).toEqual([["Savings", "cash", "EUR"], ["Loan", "debt", "EUR"]]);
    expect(r.errors.map((e) => e.line)).toEqual([4, 5, 6]);
  });
  it("requires a name column", () => {
    expect(assetsFromCsv("value\n1", "USD", "", id).errors[0].message).toMatch(/name/);
  });
});
