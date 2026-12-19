import { runAgent, type Content } from "@/lib/companion/agent";
import type { CompanionEvent } from "@/lib/companion/schema";
import { runTool } from "@/lib/companion/server-tools";
import { SYSTEM_PROMPT, parseChatInput } from "@/lib/guardrails";
import { bad } from "@/lib/http-response";
import { aiLive, callGemini } from "@/lib/providers/ai";
import { rateLimit } from "@/lib/rateLimit";

const PER_HOUR = Number(process.env.AI_REQUESTS_PER_HOUR) || 20;

const DEMO_REPLY = `The AI isn't connected yet, so I can't answer free-form questions.

You can still use every **Quick tool** above with real data: analyse or compare assets, project savings, convert currencies, check the economy, and X-ray your portfolio.

To switch on the conversational companion, add a GEMINI_API_KEY from Google AI Studio and restart.`;

/** Streams newline-delimited JSON events: status, source, action, text, error. */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 96_000) return bad("Request too large", 413);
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

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (e: CompanionEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        if (!aiLive()) {
          emit({ type: "text", text: DEMO_REPLY });
        } else {
          const today = new Date().toISOString().slice(0, 10);
          const system = `${SYSTEM_PROMPT}\n\nToday is ${today}.${input.finances ? " The user has shared their finances for this chat (call get_my_finances)." : " The user has not shared their finances."}${input.context ? `\nPage context: ${input.context}` : ""}`;
          const contents: Content[] = input.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
          await runAgent({ system, contents, callModel: callGemini, runTool: (n, a) => runTool(n, a, input.finances), emit });
        }
      } catch (e) {
        emit({ type: "error", message: e instanceof Error ? e.message : "Something went wrong." });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", ...(aiLive() ? {} : { "X-Demo": "1" }) } });
}
