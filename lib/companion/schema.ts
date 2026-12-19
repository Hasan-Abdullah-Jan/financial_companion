/** Tools the companion can call. Shared by the agent loop, the server and the no-AI tool panel. */

const RANGE = { type: "string", enum: ["1M", "3M", "6M", "1Y", "5Y"], description: "Look-back period" };

export const TOOL_DECLARATIONS = [
  {
    name: "get_quotes",
    description: "Latest real prices for up to 8 symbols (stocks, ETFs, crypto pairs like BTC/USD, gold as XAU/USD). Includes source and timestamp.",
    parameters: { type: "object", properties: { symbols: { type: "array", items: { type: "string" } } }, required: ["symbols"] },
  },
  {
    name: "analyze_asset",
    description: "Price plus computed performance and risk for one symbol over a period: total and annualised return, volatility, max drawdown, distance from high.",
    parameters: { type: "object", properties: { symbol: { type: "string" }, range: RANGE }, required: ["symbol"] },
  },
  {
    name: "compare_assets",
    description: "Side-by-side computed return, volatility and drawdown for 2–5 symbols over the same period.",
    parameters: { type: "object", properties: { symbols: { type: "array", items: { type: "string" } }, range: RANGE }, required: ["symbols"] },
  },
  {
    name: "search_symbols",
    description: "Find ticker symbols for a company, fund or asset name.",
    parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
  },
  {
    name: "get_news",
    description: "Recent real headlines (last 3 days) for topics or company names.",
    parameters: { type: "object", properties: { topics: { type: "array", items: { type: "string" } } }, required: ["topics"] },
  },
  {
    name: "get_economy",
    description: "Latest official US indicators from FRED: CPI inflation (YoY), Fed funds rate, 10-year Treasury yield, unemployment.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "convert_currency",
    description: "Convert an amount between currencies at today's reference rate.",
    parameters: {
      type: "object",
      properties: { amount: { type: "number" }, from: { type: "string" }, to: { type: "string" } },
      required: ["amount", "from", "to"],
    },
  },
  {
    name: "project_savings",
    description: "Project savings in today's money under cautious (2%), balanced (4%) and optimistic (6%) real returns; optionally time to reach a target.",
    parameters: {
      type: "object",
      properties: {
        start: { type: "number" },
        monthly: { type: "number" },
        years: { type: "number" },
        target: { type: "number" },
        currency: { type: "string" },
      },
      required: ["start", "monthly", "years"],
    },
  },
  {
    name: "get_my_finances",
    description:
      "The user's own finances, if they chose to share them: net worth, holdings, allocation, currency exposure, liquidity, debt, gains, goals, watchlist and alerts. Call this before answering anything about the user's situation.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "propose_action",
    description:
      "Offer the user a one-tap action they must confirm: create a price alert, add to watchlist, or create a savings goal. Use when the user asks for one or clearly would benefit.",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["create_alert", "add_to_watchlist", "create_goal"] },
        symbol: { type: "string" },
        condition: { type: "string", enum: ["above", "below", "move"] },
        threshold: { type: "number" },
        name: { type: "string" },
        target: { type: "number" },
        deadline: { type: "string", description: "YYYY-MM" },
        monthly: { type: "number" },
        reason: { type: "string", description: "One short sentence shown to the user" },
      },
      required: ["type", "reason"],
    },
  },
] as const;

export type ToolName = (typeof TOOL_DECLARATIONS)[number]["name"];
export const TOOL_NAMES = TOOL_DECLARATIONS.map((t) => t.name) as ToolName[];
/** Tools anyone can run directly (no AI, no personal data). */
export const PUBLIC_TOOLS: ToolName[] = ["get_quotes", "analyze_asset", "compare_assets", "search_symbols", "get_news", "get_economy", "convert_currency", "project_savings"];

export type CompanionAction =
  | { type: "create_alert"; symbol: string; condition: "above" | "below" | "move"; threshold: number; reason: string }
  | { type: "add_to_watchlist"; symbol: string; reason: string }
  | { type: "create_goal"; name: string; target: number; deadline: string; monthly: number; reason: string };

export type CompanionEvent =
  | { type: "status"; text: string }
  | { type: "source"; label: string }
  | { type: "action"; action: CompanionAction }
  | { type: "text"; text: string }
  | { type: "error"; message: string };

export interface ToolOutcome {
  result: unknown; // sent back to the model
  sources?: string[]; // shown to the user
  action?: CompanionAction;
}

/** Human-readable progress line for a tool call. */
export function statusFor(name: string, args: Record<string, unknown>): string {
  const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, 5).join(", ") : String(v ?? ""));
  switch (name) {
    case "get_quotes": return `Checking live prices: ${list(args.symbols)}`;
    case "analyze_asset": return `Analysing ${String(args.symbol ?? "")} over ${String(args.range ?? "1Y")}`;
    case "compare_assets": return `Comparing ${list(args.symbols)}`;
    case "search_symbols": return `Searching for “${String(args.query ?? "")}”`;
    case "get_news": return `Reading news: ${list(args.topics)}`;
    case "get_economy": return "Checking the latest economic data";
    case "convert_currency": return `Converting ${String(args.from ?? "")} → ${String(args.to ?? "")}`;
    case "project_savings": return "Running savings projections";
    case "get_my_finances": return "Reviewing your finances";
    case "propose_action": return "Preparing a suggestion for you to confirm";
    default: return "Working…";
  }
}

/** Validates a model-proposed action; anything malformed is dropped. */
export function parseAction(a: Record<string, unknown>, normalize: (s: unknown) => string | null): CompanionAction | null {
  const reason = typeof a.reason === "string" ? a.reason.slice(0, 200) : "";
  const pos = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null);
  if (a.type === "create_alert") {
    const symbol = normalize(a.symbol);
    const threshold = pos(a.threshold);
    const condition = a.condition === "above" || a.condition === "below" || a.condition === "move" ? a.condition : null;
    return symbol && threshold && condition ? { type: "create_alert", symbol, condition, threshold, reason } : null;
  }
  if (a.type === "add_to_watchlist") {
    const symbol = normalize(a.symbol);
    return symbol ? { type: "add_to_watchlist", symbol, reason } : null;
  }
  if (a.type === "create_goal") {
    const target = pos(a.target);
    const name = typeof a.name === "string" && a.name.trim() ? a.name.trim().slice(0, 60) : null;
    const deadline = typeof a.deadline === "string" && /^\d{4}-\d{2}$/.test(a.deadline) ? a.deadline : null;
    const monthly = typeof a.monthly === "number" && a.monthly >= 0 ? a.monthly : 0;
    return target && name && deadline ? { type: "create_goal", name, target, deadline, monthly, reason } : null;
  }
  return null;
}
