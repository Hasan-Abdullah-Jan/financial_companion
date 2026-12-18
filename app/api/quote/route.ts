import { bad, json } from "@/lib/http-response";
import { getQuote, marketLive } from "@/lib/providers/market";
import type { Quote } from "@/lib/types";
import { parseSymbolList } from "@/lib/validate";

const MAX = 12; // Twelve Data free tier: 8 credits/minute, cached 5 min per symbol

export async function GET(request: Request) {
  const symbols = parseSymbolList(new URL(request.url).searchParams.get("symbols"), MAX);
  if (!symbols.length) return bad("Provide ?symbols=AAPL,MSFT");
  const results = await Promise.all(symbols.map(async (s) => [s, await getQuote(s)] as const));
  const quotes: Quote[] = [];
  const errors: { symbol: string; error: string }[] = [];
  for (const [symbol, r] of results) {
    if (r.ok) quotes.push(r.data);
    else errors.push({ symbol, error: r.error });
  }
  return json({ quotes, errors, live: marketLive() }, 200, 60);
}
