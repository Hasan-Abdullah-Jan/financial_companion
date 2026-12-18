import { bad } from "@/lib/http-response";
import { parseChatInput } from "@/lib/guardrails";
import { aiLive, streamAnswer } from "@/lib/providers/ai";
import { rateLimit } from "@/lib/rateLimit";

const PER_HOUR = Number(process.env.AI_REQUESTS_PER_HOUR) || 20;

const DEMO_REPLY = `The AI companion isn't connected yet.

To enable it, add a GEMINI_API_KEY from Google AI Studio to your environment and restart. Everything else in the app — wealth tracking, markets, news and alerts — works without it.`;

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 64_000) return bad("Request too large", 413);
  const ip = (request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const limit = rateLimit(`chat:${ip}`, PER_HOUR, 3_600_000, Date.now());
  if (!limit.ok) return bad(`Hourly AI limit reached. Try again in ${Math.ceil(limit.retryAfter / 60)} min.`, 429);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return bad("Invalid JSON");
  }
  const input = parseChatInput(body);
  if ("error" in input) return bad(input.error);

  const headers = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };
  if (!aiLive()) return new Response(DEMO_REPLY, { headers: { ...headers, "X-Demo": "1" } });

  try {
    return new Response(await streamAnswer(input.messages, input.context), { headers });
  } catch (e) {
    return bad(e instanceof Error ? e.message : "AI unavailable", 503);
  }
}
