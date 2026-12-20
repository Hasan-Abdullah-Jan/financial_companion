"use client";

import Link from "next/link";
import { useState } from "react";
import { money, moneyParts, pct } from "@/lib/format";
import type { Health } from "@/lib/health";
import { CATEGORY_LABEL, type NetWorthSnapshot } from "@/lib/types";
import type { NetWorth } from "@/lib/wealth";
import { LineChart } from "./LineChart";
import { useCountUp } from "./motion";
import { Skeleton } from "./ui";

const PALETTE = ["#3ddc97", "#5b8def", "#f5c451", "#c084fc", "#ff9f6b", "#4dd0e1", "#9aa5b8"];
const PERIODS = [
  { id: "1W", days: 7 },
  { id: "1M", days: 30 },
  { id: "3M", days: 91 },
  { id: "1Y", days: 365 },
  { id: "All", days: 100_000 },
] as const;

function Big({ value, currency }: { value: number; currency: string }) {
  const v = useCountUp(value);
  const { whole, cents } = moneyParts(v, currency);
  return (
    <p className="sensitive text-5xl font-semibold tracking-[-0.035em] tabular md:text-6xl">
      {whole}
      <span className="text-[0.5em] font-medium tracking-normal text-muted">{cents}</span>
    </p>
  );
}

/** The Overview's hero: net worth with period change, trend, mix and the numbers that matter. */
export function NetWorthHero({ nw, history, health, runwayMonths, loading, hydrated }: { nw: NetWorth; history: NetWorthSnapshot[]; health: Health | null; runwayMonths: number | null; loading: boolean; hydrated: boolean }) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>("1M");
  const series = history.filter((h) => h.currency === nw.currency);
  const days = PERIODS.find((p) => p.id === period)!.days;
  const last = series.at(-1)?.date;
  const cutoff = last ? new Date(Date.parse(last) - days * 864e5).toISOString().slice(0, 10) : "";
  const slice = series.filter((h) => h.date >= cutoff);
  const first = slice[0]?.value;
  const change = first !== undefined && slice.length >= 2 ? nw.total - first : null;
  const changePct = change !== null && first ? (change / Math.abs(first)) * 100 : null;
  const hasData = nw.byCategory.length > 0 || nw.debt > 0;

  if (!hydrated) return <Skeleton className="h-80 w-full rounded-2xl" />;

  if (!hasData)
    return (
      <section className="surface glow rounded-2xl border border-line p-6 md:p-8">
        <p className="text-sm text-muted">Net worth</p>
        <Big value={0} currency={nw.currency} />
        <p className="mt-3 max-w-md text-sm text-muted">Add cash, property, gold, stocks or crypto in any currency and watch your whole picture come together.</p>
        <Link href="/wealth" className="btn-primary press mt-5 inline-flex rounded-xl px-4 py-2.5 text-sm font-semibold text-accent-ink">
          Add your first holding
        </Link>
      </section>
    );

  return (
    <section className="surface glow overflow-hidden rounded-2xl border border-line" aria-label="Net worth">
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm text-muted">
              Net worth
              {loading && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-label="Updating" />}
            </p>
            <Big value={nw.total} currency={nw.currency} />
            {change !== null && changePct !== null && (
              <p className="sensitive mt-2 flex items-center gap-2 text-sm">
                <span className={`rounded-full px-2 py-0.5 font-medium tabular ${change >= 0 ? "bg-up/10 text-up" : "bg-down/10 text-down"}`}>
                  {change >= 0 ? "▲" : "▼"} {money(Math.abs(change), nw.currency, true)} · {pct(changePct)}
                </span>
                <span className="text-muted">{period === "All" ? "since you started" : `past ${period}`}</span>
              </p>
            )}
          </div>
          <div className="flex rounded-lg border border-line bg-ink/40 p-0.5" role="tablist" aria-label="Period">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                role="tab"
                aria-selected={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={`rounded-md px-2.5 py-1 text-xs transition ${period === p.id ? "bg-white/[0.08] text-text" : "text-muted hover:text-text"}`}
              >
                {p.id}
              </button>
            ))}
          </div>
        </div>
        <div className="sensitive mt-5">
          {slice.length >= 2 ? (
            <LineChart points={slice.map((h) => ({ t: h.date, c: h.value }))} height={120} compact />
          ) : (
            <p className="grid h-[120px] place-items-center rounded-xl border border-dashed border-line text-xs text-muted">Your trend line builds as you visit — one point a day.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
        {[
          { label: "Assets", value: money(nw.assets, nw.currency, true) },
          { label: "Debt", value: money(nw.debt, nw.currency, true) },
          {
            label: "Unrealised",
            value: nw.totalGain ? `${nw.totalGain.gain >= 0 ? "+" : "−"}${money(Math.abs(nw.totalGain.gain), nw.currency, true)}` : "—",
            tone: nw.totalGain ? (nw.totalGain.gain >= 0 ? "text-up" : "text-down") : "",
          },
          runwayMonths !== null
            ? { label: "Cash runway", value: `${runwayMonths.toFixed(1)} mo` }
            : { label: "Health", value: health?.score != null ? `${health.score}/100` : "—" },
        ].map((k, i) => (
          <div key={k.label} className={`px-6 py-4 ${i % 2 ? "border-l border-line" : ""} ${i === 2 ? "border-t border-line sm:border-t-0 sm:border-l" : i === 3 ? "border-t border-line sm:border-t-0" : ""}`}>
            <p className="text-[11px] tracking-wide text-muted uppercase">{k.label}</p>
            <p className={`sensitive mt-1 text-lg font-semibold tabular ${k.tone ?? ""}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {nw.byCategory.length > 0 && (
        <div className="border-t border-line px-6 py-4">
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {nw.byCategory.map((c, i) => (
              <div key={c.category} className="rounded-full" style={{ width: `${c.share * 100}%`, background: PALETTE[i % PALETTE.length] }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
            {nw.byCategory.map((c, i) => (
              <li key={c.category} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                <span className="text-muted">{CATEGORY_LABEL[c.category]}</span>
                <span className="tabular">{Math.round(c.share * 100)}%</span>
              </li>
            ))}
            <li className="ml-auto">
              <Link href="/wealth" className="text-muted hover:text-text">
                Manage →
              </Link>
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}
