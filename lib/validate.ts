/** Market symbols: tickers, FX/crypto pairs, exchange suffixes (AAPL, BRK.B, XAU/USD, RELIANCE:NSE). */
const SYMBOL_RE = /^[A-Z0-9][A-Z0-9.:/^=-]{0,23}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;

export function normalizeSymbol(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const s = input.trim().toUpperCase();
  return SYMBOL_RE.test(s) ? s : null;
}

export function parseSymbolList(input: string | null, max: number): string[] {
  if (!input) return [];
  const out = new Set<string>();
  for (const part of input.split(",")) {
    const s = normalizeSymbol(part);
    if (s) out.add(s);
    if (out.size >= max) break;
  }
  return [...out];
}

export function isCurrency(input: unknown): input is string {
  return typeof input === "string" && CURRENCY_RE.test(input);
}

export function isFiniteNumber(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}

/** Parses provider numeric strings; returns null for "", ".", "NaN" etc. */
export function num(input: unknown): number | null {
  if (typeof input === "number") return Number.isFinite(input) ? input : null;
  if (typeof input !== "string" || input.trim() === "") return null;
  const n = Number(input);
  return Number.isFinite(n) ? n : null;
}
