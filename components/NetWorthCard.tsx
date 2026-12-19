"use client";

import Link from "next/link";
import { LineChart } from "./LineChart";
import { CountUp } from "./motion";
import { Badge, Card, Change, Skeleton } from "./ui";
import { money, pct } from "@/lib/format";
import type { NetWorth } from "@/lib/wealth";
import { CATEGORY_LABEL, type NetWorthSnapshot } from "@/lib/types";

const PALETTE = ["#3ddc97", "#5b8def", "#f5c451", "#c084fc", "#ff9f6b", "#4dd0e1", "#9aa5b8"];

export function NetWorthCard({ nw, history, loading, hydrated, className = "" }: { nw: NetWorth; history: NetWorthSnapshot[]; loading: boolean; hydrated: boolean; className?: string }) {
  const series = history.filter((h) => h.currency === nw.currency);
  const prev = series.length >= 2 ? series[series.length - 2].value : null;
  const delta = prev && prev !== 0 ? ((nw.total - prev) / Math.abs(prev)) * 100 : null;
  const hasData = nw.byCategory.length > 0 || nw.debt > 0;

  return (
    <Card
      className={className}
      title="Net worth"
      action={
        <Link href="/wealth" className="text-xs text-muted hover:text-text">
          Manage →
        </Link>
      }
    >
      {!hydrated ? (
        <Skeleton className="h-10 w-48" />
      ) : !hasData ? (
        <div>
          <p className="text-3xl font-semibold tracking-tight tabular">{money(0, nw.currency)}</p>
          <p className="mt-2 text-sm text-muted">
            Add cash, property, gold, stocks or crypto in any currency to see your full picture.{" "}
            <Link href="/wealth" className="text-accent hover:underline">
              Add your first asset
            </Link>
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="sensitive text-4xl font-semibold tracking-tight md:text-5xl">
              <CountUp value={nw.total} format={(n) => money(n, nw.currency)} />
            </p>
            {delta !== null && <Change value={delta} className="text-sm" />}
            {loading && <Badge>Updating…</Badge>}
          </div>
          <p className="sensitive mt-1 text-xs text-muted tabular">
            Assets {money(nw.assets, nw.currency, true)} · Debt {money(nw.debt, nw.currency, true)}
            {nw.totalGain && (
              <>
                {" · "}Unrealised {nw.totalGain.gain >= 0 ? "gain" : "loss"}{" "}
                <span className={nw.totalGain.gain >= 0 ? "text-up" : "text-down"}>
                  {nw.totalGain.gain >= 0 ? "+" : "−"}
                  {money(Math.abs(nw.totalGain.gain), nw.currency, true)} ({pct(nw.totalGain.pct)})
                </span>
              </>
            )}
          </p>
          {series.length >= 2 && (
            <div className="sensitive mt-4">
              <LineChart points={series.map((h) => ({ t: h.date, c: h.value }))} height={64} compact />
            </div>
          )}
          {nw.byCategory.length > 0 && (
            <div className="mt-5">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-panel-2" aria-hidden>
                {nw.byCategory.map((c, i) => (
                  <div key={c.category} style={{ width: `${c.share * 100}%`, background: PALETTE[i % PALETTE.length] }} />
                ))}
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
                {nw.byCategory.map((c, i) => (
                  <li key={c.category} className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                    <span className="text-muted">{CATEGORY_LABEL[c.category]}</span>
                    <span className="ml-auto tabular">{Math.round(c.share * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
