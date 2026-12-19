import { PUBLIC_TOOLS, type ToolName } from "@/lib/companion/schema";
import { runTool } from "@/lib/companion/server-tools";
import { bad, json } from "@/lib/http-response";
import { rateLimit } from "@/lib/rateLimit";

/** Runs a public companion tool directly — real data, no AI needed. */
export async function POST(request: Request) {
  const ip = (request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (!rateLimit(`tools:${ip}`, 120, 3_600_000, Date.now()).ok) return bad("Too many requests, try again later.", 429);
  let body: { name?: unknown; args?: unknown };
  try {
    body = await request.json();
  } catch {
    return bad("Invalid JSON");
  }
  const name = body.name as ToolName;
  if (!PUBLIC_TOOLS.includes(name)) return bad("Unknown tool");
  const args = body.args && typeof body.args === "object" && !Array.isArray(body.args) ? (body.args as Record<string, unknown>) : {};
  const out = await runTool(name, args, null);
  return json({ result: out.result, sources: out.sources ?? [] });
}
