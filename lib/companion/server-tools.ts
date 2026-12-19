import "server-only";
import { convertAmount, seriesStats } from "../analytics";
import { getRates } from "../providers/fx";
import { getIndicators } from "../providers/macro";
import { getQuote, getSeries, searchSymbols, tradesAllWeek } from "../providers/market";
import { buildQuery, finnhubLive, getFinnhubNews, getNews } from "../providers/news";
import { SCENARIOS, monthsToGoal, projectionSeries } from "../planning";
import { isCurrency, normalizeSymbol } from "../validate";
import { parseAction, type ToolOutcome } from "./schema";

const RANGES: Record<string, number> = { "1M": 21, "3M": 63, "6M": 126, "1Y": 252, "5Y": 1260 }; // trading days
const r2 = (n: number) => Math.round(n * 100) / 100;
const symbols = (v: unknown, max: number) =>
  [...new Set((Array.isArray(v) ? v : [v]).map(normalizeSymbol).filter((s): s is string => !!s))].slice(0, max);

async function analyze(symbol: string, range: string) {
  const days = RANGES[range] ?? RANGES["1Y"];
  const [q, s] = await Promise.all([getQuote(symbol), getSeries(symbol, days)]);
  if (!q.ok) return { symbol, error: q.error };
  const stats = s.ok ? seriesStats(s.data, tradesAllWeek(symbol) ? 365 : 252) : null;
  return {
    symbol,
    name: q.data.name,
    price: q.data.price,
    currency: q.data.currency,
    dayChangePct: r2(q.data.changePct),
    asOf: q.data.asOf,
    source: q.data.source,
    demo: q.data.demo,
    note: q.data.note,
    period: range in RANGES ? range : "1Y",
    stats: stats && {
      from: stats.from,
      to: stats.to,
      returnPct: r2(stats.returnPct),
      annualizedReturnPct: stats.annualizedReturnPct === null ? null : r2(stats.annualizedReturnPct),
      volatilityPct: r2(stats.volatilityPct),
      maxDrawdownPct: r2(stats.maxDrawdownPct),
      fromHighPct: r2(stats.fromHighPct),
      high: stats.high,
      low: stats.low,
    },
  };
}

function sourceOf(x: { source?: string; demo?: boolean; symbol?: string; asOf?: string }) {
  return x.demo ? `Demo data (not real) · ${x.symbol}` : `${x.source} · ${x.symbol}${x.asOf ? ` · ${x.asOf}` : ""}`;
}

/**
 * Executes a companion tool. `finances` is the user's opt-in snapshot from
 * their device (null when not shared). Never throws for expected failures.
 */
export async function runTool(name: string, args: Record<string, unknown>, finances: unknown): Promise<ToolOutcome> {
  switch (name) {
    case "get_quotes": {
      const list = symbols(args.symbols, 8);
      if (!list.length) return { result: { error: "No valid symbols" } };
      const rs = await Promise.all(list.map(async (s) => [s, await getQuote(s)] as const));
      const quotes = rs.map(([s, r]) =>
        r.ok
          ? { symbol: s, name: r.data.name, price: r.data.price, currency: r.data.currency, dayChangePct: r2(r.data.changePct), asOf: r.data.asOf, source: r.data.source, demo: r.data.demo, note: r.data.note }
          : { symbol: s, error: r.error },
      );
      return { result: { quotes }, sources: quotes.filter((q) => !("error" in q)).map(sourceOf) };
    }
    case "analyze_asset": {
      const [s] = symbols(args.symbol, 1);
      if (!s) return { result: { error: "Invalid symbol" } };
      const a = await analyze(s, String(args.range ?? "1Y"));
      return { result: a, sources: "error" in a ? [] : [sourceOf(a)] };
    }
    case "compare_assets": {
      const list = symbols(args.symbols, 5);
      if (list.length < 2) return { result: { error: "Give at least two valid symbols" } };
      const out = await Promise.all(list.map((s) => analyze(s, String(args.range ?? "1Y"))));
      return { result: { period: args.range ?? "1Y", assets: out }, sources: out.filter((a) => !("error" in a)).map(sourceOf) };
    }
    case "search_symbols": {
      const q = String(args.query ?? "").trim().slice(0, 40);
      if (!q) return { result: { error: "Empty query" } };
      const r = await searchSymbols(q);
      return { result: r.ok ? { matches: r.data.slice(0, 8) } : { error: r.error } };
    }
    case "get_news": {
      const topics = (Array.isArray(args.topics) ? args.topics : [args.topics]).map((t) => String(t ?? "").slice(0, 40)).filter(Boolean).slice(0, 6);
      try {
        const items = finnhubLive() ? await getFinnhubNews(topics, [], "", "") : await getNews(buildQuery(topics) ?? "markets sourcelang:english");
        const top = items.slice(0, 8).map((n) => ({ title: n.title, source: n.source, publishedAt: n.publishedAt, url: n.url }));
        return { result: { headlines: top }, sources: top.length ? [`${finnhubLive() ? "Finnhub" : "GDELT"} news · ${top.length} headlines`] : [] };
      } catch {
        return { result: { error: "News is unavailable right now" } };
      }
    }
    case "get_economy": {
      const r = await getIndicators();
      return r.ok ? { result: { indicators: r.data }, sources: ["FRED, Federal Reserve Bank of St. Louis"] } : { result: { error: r.error } };
    }
    case "convert_currency": {
      const amount = Number(args.amount);
      const from = String(args.from ?? "").toUpperCase();
      const to = String(args.to ?? "").toUpperCase();
      if (!Number.isFinite(amount) || !isCurrency(from) || !isCurrency(to)) return { result: { error: "Invalid amount or currency" } };
      const fx = await getRates();
      if (!fx.ok) return { result: { error: "Exchange rates unavailable" } };
      const c = convertAmount(amount, from, to, fx.data.rates);
      return c
        ? { result: { amount, from, to, converted: r2(c.amount), rate: c.rate, updated: fx.data.updated }, sources: [`ExchangeRate-API · ${fx.data.updated}`] }
        : { result: { error: `No rate for ${from} or ${to}` } };
    }
    case "project_savings": {
      const start = Math.max(0, Number(args.start) || 0);
      const monthly = Math.max(0, Number(args.monthly) || 0);
      const years = Math.min(60, Math.max(1, Math.round(Number(args.years) || 10)));
      const target = Number(args.target) > 0 ? Number(args.target) : null;
      const end = projectionSeries(start, monthly, years)[years];
      return {
        result: {
          assumptions: "Real (after-inflation) annual returns; values in today's money; illustrative, not guaranteed.",
          currency: args.currency ?? null,
          years,
          paidIn: r2(end.contributed),
          scenarios: SCENARIOS.map((s, i) => ({
            scenario: s.label,
            realReturnPct: s.rate * 100,
            endValue: r2(end.values[i]),
            monthsToTarget: target === null ? undefined : monthsToGoal(start, monthly, s.rate, target),
          })),
        },
        sources: ["Projection computed by Financial Companion"],
      };
    }
    case "get_my_finances":
      return finances
        ? { result: finances, sources: ["Your data on this device (shared for this chat)"] }
        : { result: { shared: false, message: "The user has not shared their finances. Ask them to switch on “Use my finances” below the chat box, or answer generally." } };
    case "propose_action": {
      const action = parseAction(args, normalizeSymbol);
      return action ? { result: { proposed: true, note: "Shown to the user as a button; nothing happens unless they confirm." }, action } : { result: { error: "Invalid action" } };
    }
    default:
      return { result: { error: `Unknown tool ${name}` } };
  }
}
