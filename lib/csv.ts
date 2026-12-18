import { ASSET_CATEGORIES, type Asset, type AssetCategory } from "./types";
import { isCurrency, normalizeSymbol } from "./validate";

/** RFC 4180-style parser: quoted fields, escaped quotes, CRLF, comma or semicolon. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === sep) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((f) => f.trim())) rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim())) rows.push(row);
  return rows.map((r) => r.map((f) => f.trim()));
}

const ALIASES: Record<string, AssetCategory> = {
  cash: "cash", savings: "cash", bank: "cash", deposit: "cash",
  stock: "stocks", stocks: "stocks", equity: "stocks", etf: "stocks", fund: "stocks", funds: "stocks", shares: "stocks",
  crypto: "crypto", cryptocurrency: "crypto",
  gold: "gold", silver: "gold", metal: "gold", metals: "gold",
  property: "property", "real estate": "property", house: "property", land: "property",
  retirement: "retirement", pension: "retirement", "401k": "retirement",
  other: "other",
  debt: "debt", loan: "debt", mortgage: "debt", liability: "debt", "credit card": "debt",
};

const HEADERS: Record<string, string> = {
  name: "name", asset: "name", holding: "name", description: "name",
  category: "category", type: "category", class: "category",
  currency: "currency", ccy: "currency",
  value: "value", amount: "value", balance: "value",
  symbol: "symbol", ticker: "symbol",
  quantity: "quantity", qty: "quantity", units: "quantity", shares: "quantity",
  cost: "cost", "cost basis": "cost", "total cost": "cost", paid: "cost",
};

/** Accepts "1,234.50", "1 234,50", "$1,234" etc. */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[^\d,.-]/g, "");
  if (!s) return null;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > lastDot && s.length - lastComma - 1 !== 3) s = s.replace(/\./g, "").replace(",", "."); // decimal comma
  else s = s.replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export interface CsvImport {
  assets: Asset[];
  errors: { line: number; message: string }[];
}

/** Converts CSV rows into validated assets; every rejected line gets a reason. */
export function assetsFromCsv(text: string, defaultCurrency: string, now: string, id: () => string): CsvImport {
  const rows = parseCsv(text);
  const errors: CsvImport["errors"] = [];
  if (rows.length < 2) return { assets: [], errors: [{ line: 1, message: "Add a header row and at least one holding." }] };
  const cols = rows[0].map((h) => HEADERS[h.toLowerCase().replace(/[_-]/g, " ").trim()] ?? "");
  if (!cols.includes("name")) return { assets: [], errors: [{ line: 1, message: "A “name” column is required." }] };

  const assets: Asset[] = [];
  rows.slice(1, 501).forEach((r, i) => {
    const line = i + 2;
    const get = (k: string) => r[cols.indexOf(k)] ?? "";
    const name = get("name").slice(0, 80);
    if (!name) return errors.push({ line, message: "Missing name" });
    const catRaw = get("category").toLowerCase();
    const category: AssetCategory | undefined = catRaw ? ALIASES[catRaw] ?? (ASSET_CATEGORIES as readonly string[]).find((c) => c === catRaw) as AssetCategory | undefined : "other";
    if (!category) return errors.push({ line, message: `Unknown category “${get("category")}”` });
    const currency = (get("currency") || defaultCurrency).toUpperCase();
    if (!isCurrency(currency)) return errors.push({ line, message: `Invalid currency “${get("currency")}”` });
    const symbolRaw = get("symbol");
    const symbol = symbolRaw ? normalizeSymbol(symbolRaw) : null;
    if (symbolRaw && !symbol) return errors.push({ line, message: `Invalid symbol “${symbolRaw}”` });
    const quantity = get("quantity") ? parseAmount(get("quantity")) : null;
    const value = get("value") ? parseAmount(get("value")) : null;
    const cost = get("cost") ? parseAmount(get("cost")) : null;
    const base = { id: id(), name, category, currency, updatedAt: now, costBasis: cost && cost > 0 && category !== "debt" ? cost : undefined };
    if (symbol && quantity !== null && quantity > 0) return assets.push({ ...base, symbol, quantity });
    if (value !== null && value >= 0) return assets.push({ ...base, value: Math.abs(value) });
    errors.push({ line, message: "Needs a value, or a symbol with a quantity" });
  });
  if (rows.length > 501) errors.push({ line: 502, message: "Only the first 500 rows were read." });
  return { assets, errors };
}

export const CSV_TEMPLATE = `name,category,currency,value,symbol,quantity,cost
Emergency fund,cash,USD,12000,,,
Apple shares,stocks,USD,,AAPL,25,4200
Gold coins,gold,USD,,XAU/USD,3,
Apartment,property,AED,650000,,,
Car loan,debt,USD,8000,,,
`;
