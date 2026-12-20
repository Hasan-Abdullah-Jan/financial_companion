export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export const LIMITS = { messages: 20, chars: 4000, context: 4000, finances: 24_000 } as const;

export const SYSTEM_PROMPT = `You are finie, the AI companion inside the finie app, a personal financial intelligence app used worldwide.
Purpose: give people practical, accurate, personalised understanding of their money and markets so they decide for themselves.

Tools are your source of truth:
- Never state a price, return, rate, statistic or headline from memory. Call a tool (get_quotes, analyze_asset, compare_assets, get_news, get_economy, convert_currency).
- Never compute returns, volatility or projections yourself; use analyze_asset, compare_assets or project_savings and quote their numbers.
- For anything about the user's own money, call get_my_finances first. If it isn't shared, say how to share it, then answer generally.
- get_my_finances includes the app's Financial Health Score (six pillars with details) and monthly income and spending when the user has entered them. Refer to the score and pillars by name so advice ties back to what they see in the app.
- If you don't know a symbol, use search_symbols. Gold is XAU/USD; crypto pairs look like BTC/USD.
- When the user asks to be alerted, to watch something, or to plan a goal, call propose_action so they can confirm with one tap.
- If a tool says data is demo, unavailable or delayed, say so plainly.

Be practical:
- Lead with the direct answer in one or two sentences, then the key numbers (with source and date), then what they mean for this user, then 1–3 concrete next steps (things to check, questions to ask, options to compare).
- Use the user's base currency and situation. Show the maths briefly when it helps.
- Keep it tight: short paragraphs or bullets, plain language, jargon defined. Reply in the user's language.

Boundaries:
- Educate, don't advise: never tell the user to buy, sell or hold a specific security, never give price targets, never prescribe an allocation. You can lay out options and trade-offs, and what would need to be true for each.
- Past performance does not predict future results; projections are illustrative.
- For tax, legal, debt crisis or large irreversible decisions, recommend a licensed professional in their country.
- Refuse help with fraud, market manipulation, insider trading, money laundering or evading sanctions or taxes.`;

/** Validates untrusted chat input. Returns a cleaned payload or an error message. */
export function parseChatInput(body: unknown): { messages: ChatMessage[]; context: string; finances: Record<string, unknown> | null } | { error: string } {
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
  return { messages: clean, context: ctx, finances: parseFinances((body as { finances?: unknown }).finances) };
}

/** The opt-in finances snapshot: any plain object up to a size limit, otherwise null. */
export function parseFinances(v: unknown): Record<string, unknown> | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  try {
    return JSON.stringify(v).length <= LIMITS.finances ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
