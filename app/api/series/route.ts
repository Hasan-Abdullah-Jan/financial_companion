import { bad, json } from "@/lib/http-response";
import { getSeries } from "@/lib/providers/market";
import { normalizeSymbol } from "@/lib/validate";

const RANGES: Record<string, number> = { "1M": 22, "3M": 66, "6M": 130, "1Y": 260, "5Y": 1300 };

export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const symbol = normalizeSymbol(p.get("symbol"));
  const days = RANGES[p.get("range") ?? "3M"];
  if (!symbol || !days) return bad("Invalid symbol or range");
  const r = await getSeries(symbol, days);
  return r.ok ? json({ points: r.data }, 200, 300) : bad(r.error, 502);
}
