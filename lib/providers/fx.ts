import "server-only";
import { cacheLife } from "next/cache";
import type { Result } from "../types";
import { getJson } from "./http";

export interface FxRates {
  base: "USD";
  rates: Record<string, number>;
  updated: string;
}

/** Daily reference rates for 160+ currencies. Attribution required: "Rates by Exchange Rate API". */
export async function getRates(): Promise<Result<FxRates>> {
  "use cache";
  const r = await getJson("https://open.er-api.com/v6/latest/USD");
  const d = r.ok ? (r.data as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string }) : null;
  if (!d || d.result !== "success" || !d.rates) {
    cacheLife({ stale: 30, revalidate: 60, expire: 120 });
    return { ok: false, error: r.ok ? "Exchange rates unavailable" : r.error };
  }
  cacheLife("hours");
  return { ok: true, data: { base: "USD", rates: d.rates, updated: d.time_last_update_utc ?? "" } };
}
