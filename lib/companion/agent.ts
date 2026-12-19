import { TOOL_DECLARATIONS, statusFor, type CompanionEvent, type ToolOutcome } from "./schema";

type Part = { text?: string; functionCall?: { id?: string; name: string; args?: Record<string, unknown> }; [k: string]: unknown };
export type Content = { role: "user" | "model"; parts: Part[] };
export type ModelCall = (body: Record<string, unknown>) => Promise<{ candidates?: { content?: Content; finishReason?: string }[] }>;
export type ToolRunner = (name: string, args: Record<string, unknown>) => Promise<ToolOutcome>;

const MAX_ROUNDS = 6;
const MAX_CALLS_PER_ROUND = 6;

/**
 * Agent loop: the model may call tools; each result is fed back until it
 * answers in text. Tool progress, sources and proposed actions are emitted
 * as events so the UI can show its work.
 */
export async function runAgent(opts: {
  system: string;
  contents: Content[];
  callModel: ModelCall;
  runTool: ToolRunner;
  emit: (e: CompanionEvent) => void;
}): Promise<void> {
  const contents = [...opts.contents];
  const seenSources = new Set<string>();
  for (let round = 0; round <= MAX_ROUNDS; round++) {
    const final = round === MAX_ROUNDS;
    const res = await opts.callModel({
      systemInstruction: { parts: [{ text: opts.system }] },
      contents,
      tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
      toolConfig: { functionCallingConfig: { mode: final ? "NONE" : "AUTO" } },
      generationConfig: { temperature: 0.3, maxOutputTokens: 1600 },
    });
    const cand = res.candidates?.[0];
    const content = cand?.content;
    const parts = content?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall).map((p) => p.functionCall!).slice(0, MAX_CALLS_PER_ROUND);

    if (!calls.length) {
      const text = parts.map((p) => p.text ?? "").join("").trim();
      if (text) opts.emit({ type: "text", text });
      else opts.emit({ type: "error", message: cand?.finishReason === "SAFETY" ? "I can't help with that request." : "No answer was returned. Please rephrase and try again." });
      return;
    }

    contents.push({ role: "model", parts }); // keep model parts verbatim (incl. thought signatures)
    const responses: Part[] = [];
    for (const call of calls) {
      const args = call.args ?? {};
      opts.emit({ type: "status", text: statusFor(call.name, args) });
      let outcome: ToolOutcome;
      try {
        outcome = await opts.runTool(call.name, args);
      } catch {
        outcome = { result: { error: "Tool failed; tell the user this data is unavailable right now." } };
      }
      for (const s of outcome.sources ?? []) {
        if (!seenSources.has(s)) {
          seenSources.add(s);
          opts.emit({ type: "source", label: s });
        }
      }
      if (outcome.action) opts.emit({ type: "action", action: outcome.action });
      responses.push({ functionResponse: { ...(call.id ? { id: call.id } : {}), name: call.name, response: { result: outcome.result } } });
    }
    contents.push({ role: "user", parts: responses });
  }
}
