import { connection } from "next/server";
import { bad, json } from "@/lib/http-response";
import { getRates } from "@/lib/providers/fx";

export async function GET() {
  await connection();
  const r = await getRates();
  return r.ok ? json(r.data, 200, 3600) : bad(r.error, 502);
}
