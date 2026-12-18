export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export const LIMITS = { messages: 20, chars: 4000, context: 4000 } as const;

export const SYSTEM_PROMPT = `You are the AI companion inside a personal financial intelligence app.
Purpose: help people understand money, markets and their own finances so they decide for themselves.

Rules:
1. Educate, don't advise. Never tell the user to buy, sell or hold a specific security, never give price targets, and never prescribe a personal allocation. Explain concepts, trade-offs, risks and the questions worth asking instead.
2. Be truthful. Use only figures present in the conversation or the provided context; never invent prices, returns, news or statistics. If you don't know, say so. Past performance does not predict future results.
3. Use the user's context (holdings, watchlist, quotes) only to make explanations relevant, and state the "as of" date when citing figures from it.
4. For tax, legal, debt-crisis or large irreversible decisions, recommend a licensed professional in the user's country.
5. Refuse help with fraud, market manipulation, insider trading, money laundering or evading sanctions or taxes.
6. Style: clear, warm, succinct. Lead with the answer. Use short paragraphs or bullets and plain language; define jargon. Reply in the user's language.`;

/** Validates untrusted chat input. Returns a cleaned payload or an error message. */
export function parseChatInput(body: unknown): { messages: ChatMessage[]; context: string } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid request" };
  const { messages, context } = body as { messages?: unknown; context?: unknown };
  if (!Array.isArray(messages) || messages.length === 0) return { error: "No messages" };
  if (messages.length > LIMITS.messages) return { error: "Conversation too long — start a new chat" };
  const clean: ChatMessage[] = [];
  for (const m of messages) {
    const role = (m as ChatMessage)?.role;
    const content = (m as ChatMessage)?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return { error: "Invalid message" };
    const text = content.trim();
    if (!text) return { error: "Empty message" };
    if (text.length > LIMITS.chars) return { error: `Messages are limited to ${LIMITS.chars} characters` };
    clean.push({ role, content: text });
  }
  if (clean[clean.length - 1].role !== "user") return { error: "Last message must be from the user" };
  const ctx = typeof context === "string" ? context.slice(0, LIMITS.context) : "";
  return { messages: clean, context: ctx };
}
