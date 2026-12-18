import type { Result } from "../types";

/** GET JSON with timeout. Never throws: callers branch on `ok`. */
export async function getJson(url: string, init?: RequestInit, timeoutMs = 8000): Promise<Result<unknown>> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: `Upstream ${res.status}` };
    try {
      return { ok: true, data: JSON.parse(text) };
    } catch {
      return { ok: false, error: text.slice(0, 160) || "Invalid upstream response" };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "Upstream timeout" : "Network error" };
  }
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
