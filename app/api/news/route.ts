import { bad, json } from "@/lib/http-response";
import { buildQuery, getNews } from "@/lib/providers/news";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("topics") ?? "";
  const topics = raw.split(",").map((t) => t.trim()).filter((t) => t.length <= 40);
  const query = buildQuery(topics);
  if (!query) return bad("Add at least one topic of 3+ characters");
  const r = await getNews(query);
  return r.ok ? json({ items: r.data }, 200, 300) : bad(r.error, 502);
}
