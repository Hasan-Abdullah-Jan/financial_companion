import { bad, json } from "@/lib/http-response";
import { buildQuery, finnhubLive, getFinnhubNews, getNews } from "@/lib/providers/news";
import { parseSymbolList } from "@/lib/validate";

export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const topics = (p.get("topics") ?? "").split(",").map((t) => t.trim()).filter((t) => t.length <= 40).slice(0, 12);
  const symbols = parseSymbolList(p.get("symbols"), 5).filter((s) => !s.includes("/"));
  try {
    if (finnhubLive()) {
      const to = new Date();
      const from = new Date(to.getTime() - 3 * 86_400_000);
      return json({ items: await getFinnhubNews(topics, symbols, from.toISOString().slice(0, 10), to.toISOString().slice(0, 10)) }, 200, 300);
    }
    const query = buildQuery(topics);
    if (!query) return bad("Add at least one topic of 3+ characters");
    return json({ items: await getNews(query) }, 200, 300);
  } catch {
    return bad("News is temporarily unavailable", 502);
  }
}
