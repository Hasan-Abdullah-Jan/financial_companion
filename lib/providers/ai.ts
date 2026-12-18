import "server-only";
import { SYSTEM_PROMPT, type ChatMessage } from "../guardrails";

const key = () => process.env.GEMINI_API_KEY ?? "";
const model = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";
export const aiLive = () => key().length > 0;

/**
 * Streams plain-text tokens from Gemini (Google AI Studio key).
 * Note: on the free tier Google may use prompts to improve its products —
 * switch to a paid tier before handling real users' financial data.
 */
export async function streamAnswer(messages: ChatMessage[], context: string): Promise<ReadableStream<Uint8Array>> {
  const system = context ? `${SYSTEM_PROMPT}\n\nUser context (shared by the user for this question):\n${context}` : SYSTEM_PROMPT;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model())}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key() },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: { temperature: 0.4, maxOutputTokens: 1200 },
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );
  if (!res.ok || !res.body) {
    throw new Error(res.status === 429 ? "The AI is busy right now. Please try again in a minute." : "The AI service is unavailable.");
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();
  let buffer = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        try {
          const json = JSON.parse(line.slice(5));
          const parts: { text?: string }[] = json?.candidates?.[0]?.content?.parts ?? [];
          const text = parts.map((p) => p.text ?? "").join("");
          if (text) controller.enqueue(encoder.encode(text));
        } catch {
          /* ignore keep-alives and partial frames */
        }
      }
    },
    cancel() {
      void reader.cancel();
    },
  });
}
