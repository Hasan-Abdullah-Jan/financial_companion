export function money(value: number, currency: string, compact = false): string {
  try {
    const big = compact && Math.abs(value) >= 100_000;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: big ? "compact" : "standard",
      minimumFractionDigits: compact ? 0 : 2,
      maximumFractionDigits: big ? 1 : compact ? 0 : Math.abs(value) < 1 && value !== 0 ? 4 : 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export function pct(value: number, signed = true): string {
  const s = `${Math.abs(value).toFixed(2)}%`;
  if (!signed) return s;
  return value > 0 ? `+${s}` : value < 0 ? `−${s}` : s;
}

export function price(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: Math.abs(value) < 1 ? 6 : 2,
    minimumFractionDigits: 2,
  }).format(value);
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export const COMMON_CURRENCIES = [
  "USD", "EUR", "GBP", "JPY", "CNY", "INR", "PKR", "AED", "SAR", "CAD",
  "AUD", "CHF", "SGD", "HKD", "TRY", "BRL", "MXN", "ZAR", "NGN", "KRW",
] as const;
