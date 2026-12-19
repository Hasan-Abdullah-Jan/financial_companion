import { describe, expect, it } from "vitest";
import { runAgent, type ModelCall } from "@/lib/companion/agent";
import { parseAction, type CompanionEvent } from "@/lib/companion/schema";
import { normalizeSymbol } from "@/lib/validate";

describe("runAgent", () => {
  it("runs tools, feeds results back, emits sources/actions and the final answer", async () => {
    const bodies: Record<string, unknown>[] = [];
    const script = [
      { candidates: [{ content: { role: "model" as const, parts: [{ functionCall: { id: "c1", name: "get_quotes", args: { symbols: ["BTC/USD"] } }, thoughtSignature: "sig" }] } }] },
      { candidates: [{ content: { role: "model" as const, parts: [{ functionCall: { name: "propose_action", args: { type: "add_to_watchlist", symbol: "BTC/USD", reason: "track it" } } }] } }] },
      { candidates: [{ content: { role: "model" as const, parts: [{ text: "Bitcoin is $45,000 (Coinbase)." }] } }] },
    ];
    const callModel: ModelCall = async (body) => {
      bodies.push(JSON.parse(JSON.stringify(body)));
      return script[bodies.length - 1];
    };
    const events: CompanionEvent[] = [];
    await runAgent({
      system: "sys",
      contents: [{ role: "user", parts: [{ text: "btc?" }] }],
      callModel,
      runTool: async (name, args) =>
        name === "get_quotes"
          ? { result: { quotes: [{ symbol: "BTC/USD", price: 45000 }] }, sources: ["Coinbase · BTC/USD"] }
          : { result: { proposed: true }, action: parseAction(args, normalizeSymbol) ?? undefined },
      emit: (e) => events.push(e),
    });
    expect(events.map((e) => e.type)).toEqual(["status", "source", "status", "action", "text"]);
    expect(events.at(-1)).toEqual({ type: "text", text: "Bitcoin is $45,000 (Coinbase)." });
    // Model parts (with thought signature) are replayed verbatim and the response carries the call id.
    const second = bodies[1].contents as { role: string; parts: Record<string, unknown>[] }[];
    expect(second[1]).toEqual({ role: "model", parts: [{ functionCall: { id: "c1", name: "get_quotes", args: { symbols: ["BTC/USD"] } }, thoughtSignature: "sig" }] });
    expect(second[2].parts[0]).toEqual({ functionResponse: { id: "c1", name: "get_quotes", response: { result: { quotes: [{ symbol: "BTC/USD", price: 45000 }] } } } });
  });

  it("forces a text answer after the round limit and survives tool errors", async () => {
    let n = 0;
    const modes: string[] = [];
    const callModel: ModelCall = async (body) => {
      modes.push((body.toolConfig as { functionCallingConfig: { mode: string } }).functionCallingConfig.mode);
      n++;
      return modes.at(-1) === "NONE"
        ? { candidates: [{ content: { role: "model", parts: [{ text: "done" }] } }] }
        : { candidates: [{ content: { role: "model", parts: [{ functionCall: { name: "get_economy", args: {} } }] } }] };
    };
    const events: CompanionEvent[] = [];
    await runAgent({ system: "", contents: [], callModel, runTool: async () => { throw new Error("x"); }, emit: (e) => events.push(e) });
    expect(n).toBe(7);
    expect(modes.at(-1)).toBe("NONE");
    expect(events.at(-1)).toEqual({ type: "text", text: "done" });
  });
});

describe("parseAction", () => {
  it("accepts valid actions and drops malformed ones", () => {
    expect(parseAction({ type: "create_alert", symbol: "aapl", condition: "above", threshold: 250, reason: "r" }, normalizeSymbol)).toEqual({
      type: "create_alert", symbol: "AAPL", condition: "above", threshold: 250, reason: "r",
    });
    expect(parseAction({ type: "create_alert", symbol: "AAPL", condition: "sideways", threshold: 1, reason: "" }, normalizeSymbol)).toBeNull();
    expect(parseAction({ type: "create_goal", name: "Car", target: 20000, deadline: "2028-06", reason: "" }, normalizeSymbol)).toMatchObject({ monthly: 0 });
    expect(parseAction({ type: "delete_everything", reason: "" }, normalizeSymbol)).toBeNull();
  });
});
