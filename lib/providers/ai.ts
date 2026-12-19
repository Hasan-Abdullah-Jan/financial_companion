import "server-only";
import type { ModelCall } from "../companion/agent";

const key = () => process.env.GEMINI_API_KEY ?? "";
const model = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";
export const aiLive = () => key().length > 0;

/**
 * One Gemini generateContent call (function calling enabled by the agent).
 * Note: on the free tier Google may use prompts to improve its products —
 * switch to a paid tier before handling real users' financial data.
 */
export const callGemini: ModelCall = async (body) => {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model())}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key() },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) {
    throw new Error(
      res.status === 429 ? "The AI is busy right now. Please try again in a minute." : res.status === 400 || res.status === 403 ? "The AI key or model is not valid. Check GEMINI_API_KEY and GEMINI_MODEL." : "The AI service is unavailable.",
    );
  }
  return res.json();
};
