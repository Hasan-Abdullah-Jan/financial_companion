import { connection } from "next/server";
import { bad, json } from "@/lib/http-response";
import { getIndicators } from "@/lib/providers/macro";

export async function GET() {
  await connection();
  const r = await getIndicators();
  return r.ok ? json({ indicators: r.data }, 200, 3600) : bad(r.error, 502);
}
