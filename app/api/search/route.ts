import { bad, json } from "@/lib/http-response";
import { searchSymbols } from "@/lib/providers/market";

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  if (q.length < 1 || q.length > 40) return bad("Query must be 1–40 characters");
  const r = await searchSymbols(q);
  return r.ok ? json({ results: r.data }, 200, 3600) : bad(r.error, 502);
}
