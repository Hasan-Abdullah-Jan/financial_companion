import "server-only";
import { cacheLife } from "next/cache";
import { demoIndicators } from "../demo";
import type { Indicator, Result } from "../types";
import { num } from "../validate";
import { getJson, today } from "./http";

const key = () => process.env.FRED_API_KEY ?? "";

type Obs = { date: string; value: number };

async function observations(series: string, limit: number): Promise<Obs[] | null> {
  const r = await getJson(
    `https://api.stlouisfed.org/fred/series/observations?series_id=${series}&api_key=${key()}&file_type=json&sort_order=desc&limit=${limit}`,
  );
  if (!r.ok) return null;
  const obs = (r.data as { observations?: { date: string; value: string }[] }).observations ?? [];
  const clean = obs
    .map((o) => ({ date: o.date, value: num(o.value) }))
    .filter((o): o is Obs => o.value !== null);
  return clean.length ? clean : null;
}

async function fetchIndicators(): Promise<Result<Indicator[]>> {
  "use cache";
  const [cpi, ff, y10, un] = await Promise.all([
    observations("CPIAUCSL", 14),
    observations("FEDFUNDS", 1),
    observations("DGS10", 5),
    observations("UNRATE", 1),
  ]);
  const out: Indicator[] = [];
  // CPI is an index level; inflation = change vs. the same month a year earlier.
  if (cpi && cpi.length >= 13) {
    out.push({ id: "inflation", label: "US inflation (CPI, YoY)", value: +((cpi[0].value / cpi[12].value - 1) * 100).toFixed(2), unit: "%", asOf: cpi[0].date, demo: false });
  }
  if (ff) out.push({ id: "fedfunds", label: "Fed funds rate", value: ff[0].value, unit: "%", asOf: ff[0].date, demo: false });
  if (y10) out.push({ id: "us10y", label: "US 10-year yield", value: y10[0].value, unit: "%", asOf: y10[0].date, demo: false });
  if (un) out.push({ id: "unemployment", label: "US unemployment", value: un[0].value, unit: "%", asOf: un[0].date, demo: false });
  if (!out.length) {
    cacheLife({ stale: 30, revalidate: 60, expire: 120 });
    return { ok: false, error: "Economic data unavailable" };
  }
  cacheLife("hours");
  return { ok: true, data: out };
}

export function getIndicators(): Promise<Result<Indicator[]>> {
  return key() ? fetchIndicators() : Promise.resolve({ ok: true, data: demoIndicators(today()) });
}
