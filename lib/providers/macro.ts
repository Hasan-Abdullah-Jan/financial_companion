import "server-only";
import { cacheLife } from "next/cache";
import type { Indicator, Result } from "../types";
import { getText } from "./http";

/**
 * Official FRED data via its public CSV download (no key required).
 * This product uses the FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis.
 */
type Obs = { date: string; value: number };

export function parseFredCsv(csv: string): Obs[] {
  return csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [date, raw] = line.split(",");
      const value = Number(raw);
      return { date, value };
    })
    .filter((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.date) && Number.isFinite(o.value) && o.value !== 0);
}

async function series(id: string, since: string): Promise<Obs[] | null> {
  const r = await getText(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${since}`);
  if (!r.ok) return null;
  const obs = parseFredCsv(r.data);
  return obs.length ? obs : null;
}

export async function getIndicators(): Promise<Result<Indicator[]>> {
  "use cache";
  const y = new Date().getUTCFullYear();
  const [cpi, ff, y10, un] = await Promise.all([
    series("CPIAUCSL", `${y - 2}-01-01`),
    series("FEDFUNDS", `${y - 1}-01-01`),
    series("DGS10", `${y}-01-01`).then((o) => o ?? series("DGS10", `${y - 1}-11-01`)),
    series("UNRATE", `${y - 1}-01-01`),
  ]);
  const out: Indicator[] = [];
  const last = <T,>(a: T[]) => a[a.length - 1];
  // CPI is an index level; inflation = change vs. the same month a year earlier.
  if (cpi && cpi.length >= 13) {
    const now = last(cpi);
    const yearAgo = cpi[cpi.length - 13];
    out.push({ id: "inflation", label: "US inflation (CPI, YoY)", value: +((now.value / yearAgo.value - 1) * 100).toFixed(2), unit: "%", asOf: now.date, demo: false });
  }
  if (ff) out.push({ id: "fedfunds", label: "Fed funds rate", value: last(ff).value, unit: "%", asOf: last(ff).date, demo: false });
  if (y10) out.push({ id: "us10y", label: "US 10-year yield", value: last(y10).value, unit: "%", asOf: last(y10).date, demo: false });
  if (un) out.push({ id: "unemployment", label: "US unemployment", value: last(un).value, unit: "%", asOf: last(un).date, demo: false });
  if (!out.length) {
    cacheLife({ stale: 30, revalidate: 60, expire: 120 });
    return { ok: false, error: "Economic data unavailable" };
  }
  cacheLife("hours");
  return { ok: true, data: out };
}
