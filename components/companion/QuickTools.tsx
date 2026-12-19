"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { ToolName } from "@/lib/companion/schema";
import { COMMON_CURRENCIES, money, pct, price } from "@/lib/format";
import { SCENARIOS, monthsToGoal, projectionSeries } from "@/lib/planning";
import { actions, useAppState } from "@/lib/store";
import { CATEGORY_LABEL } from "@/lib/types";
import { StressTest } from "../health/StressTest";
import { ScenarioChart } from "../ScenarioChart";
import { Badge, Button, Change, Skeleton } from "../ui";
import { useFinances } from "@/lib/useFinances";

type Stats = { returnPct: number; annualizedReturnPct: number | null; volatilityPct: number; maxDrawdownPct: number; fromHighPct: number; high: number; low: number; from: string; to: string };
type Analysis = { symbol: string; name?: string; price?: number; currency?: string; dayChangePct?: number; asOf?: string; source?: string; demo?: boolean; note?: string; stats?: Stats | null; error?: string };
type Indicator = { id: string; label: string; value: number; asOf: string; demo: boolean };

const TOOLS = [
  { id: "xray", label: "Portfolio X-ray" },
  { id: "stress", label: "Stress test" },
  { id: "analyze", label: "Analyse asset" },
  { id: "compare", label: "Compare" },
  { id: "whatif", label: "What-if" },
  { id: "convert", label: "Convert" },
  { id: "economy", label: "Economy" },
] as const;
type ToolId = (typeof TOOLS)[number]["id"];
const RANGES = ["1M", "3M", "6M", "1Y", "5Y"];

async function callTool<T>(name: ToolName, args: Record<string, unknown>): Promise<{ result: T; sources: string[] }> {
  const res = await fetch("/api/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, args }) });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? "Something went wrong.");
  const err = (body.result as { error?: string })?.error;
  if (err) throw new Error(err);
  return body;
}

function useTool<T>() {
  const [state, set] = useState<{ data: T | null; sources: string[]; error: string; busy: boolean }>({ data: null, sources: [], error: "", busy: false });
  const run = async (name: ToolName, args: Record<string, unknown>) => {
    set((s) => ({ ...s, busy: true, error: "" }));
    try {
      const r = await callTool<T>(name, args);
      set({ data: r.result, sources: r.sources, error: "", busy: false });
    } catch (e) {
      set({ data: null, sources: [], error: (e as Error).message, busy: false });
    }
  };
  return { ...state, run };
}

const Stat = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <div className="rounded-lg bg-panel-2 p-3" title={hint}>
    <p className="text-[11px] tracking-wide text-muted uppercase">{label}</p>
    <p className="mt-1 font-semibold tabular-nums">{children}</p>
  </div>
);

const Sources = ({ items }: { items: string[] }) =>
  items.length ? <p className="mt-3 text-[11px] text-muted">Source: {[...new Set(items)].join(" · ")}</p> : null;

const Err = ({ msg }: { msg: string }) => (msg ? <p role="alert" className="mt-3 text-sm text-down">{msg}</p> : null);

function Explain({ onAsk, q }: { onAsk: (q: string) => void; q: string }) {
  return (
    <Button variant="ghost" className="mt-3" onClick={() => onAsk(q)}>
      ✦ Explain with AI
    </Button>
  );
}

function AnalyzeTool({ onAsk }: { onAsk: (q: string) => void }) {
  const t = useTool<Analysis>();
  const [range, setRange] = useState("1Y");
  const watch = useAppState().watchlist;
  const a = t.data;
  return (
    <div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          void t.run("analyze_asset", { symbol: String(new FormData(e.currentTarget).get("symbol") ?? ""), range });
        }}
      >
        <input name="symbol" defaultValue="BTC/USD" placeholder="AAPL, BTC/USD, XAU/USD" aria-label="Symbol" className="max-w-48 flex-1" required />
        <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Period" className="w-auto!">
          {RANGES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <Button type="submit" disabled={t.busy}>{t.busy ? "Analysing…" : "Analyse"}</Button>
      </form>
      <Err msg={t.error} />
      {t.busy && !a && <Skeleton className="mt-4 h-24 w-full" />}
      {a?.stats && a.price !== undefined && (
        <div className="mt-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="text-lg font-semibold">{a.symbol}</h3>
            <span className="text-sm text-muted">{a.name}</span>
            {a.demo && <Badge tone="warn">Demo data</Badge>}
            <span className="ml-auto text-lg font-semibold tabular-nums">{price(a.price)} {a.currency}</span>
            {a.dayChangePct !== undefined && <Change value={a.dayChangePct} />}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label={`Return (${range})`}><Change value={a.stats.returnPct} /></Stat>
            <Stat label="Annualised" hint="Compound yearly rate, shown for periods of about a year or more">{a.stats.annualizedReturnPct === null ? "—" : pct(a.stats.annualizedReturnPct)}</Stat>
            <Stat label="Volatility" hint="Annualised standard deviation of daily returns">{pct(a.stats.volatilityPct, false)}</Stat>
            <Stat label="Worst drop" hint="Largest peak-to-trough fall in the period"><span className="text-down">{pct(a.stats.maxDrawdownPct)}</span></Stat>
            <Stat label="From period high">{pct(a.stats.fromHighPct)}</Stat>
            <Stat label="Range">{price(a.stats.low)} – {price(a.stats.high)}</Stat>
          </div>
          {a.note && <p className="mt-2 text-xs text-muted">{a.note}</p>}
          <Sources items={[`${a.demo ? "Demo data (not real)" : a.source} · ${a.stats.from} → ${a.stats.to}`]} />
          <div className="flex flex-wrap gap-2">
            {!watch.includes(a.symbol) && (
              <Button variant="ghost" className="mt-3" onClick={() => actions.toggleWatch(a.symbol)}>+ Watchlist</Button>
            )}
            <Explain onAsk={onAsk} q={`Analyse ${a.symbol} over ${range}: what do its return, volatility and worst drop mean for someone considering it? Use the tools.`} />
          </div>
        </div>
      )}
    </div>
  );
}

function CompareTool({ onAsk }: { onAsk: (q: string) => void }) {
  const t = useTool<{ period: string; assets: Analysis[] }>();
  const [range, setRange] = useState("1Y");
  const rows = t.data?.assets ?? [];
  return (
    <div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const raw = String(new FormData(e.currentTarget).get("symbols") ?? "");
          void t.run("compare_assets", { symbols: raw.split(/[,\s]+/).filter(Boolean), range });
        }}
      >
        <input name="symbols" defaultValue="BTC/USD, ETH/USD, XAU/USD" placeholder="2–5 symbols, comma-separated" aria-label="Symbols" className="min-w-56 flex-1" required />
        <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Period" className="w-auto!">
          {RANGES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <Button type="submit" disabled={t.busy}>{t.busy ? "Comparing…" : "Compare"}</Button>
      </form>
      <Err msg={t.error} />
      {t.busy && !rows.length && <Skeleton className="mt-4 h-24 w-full" />}
      {rows.length > 0 && (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-left text-[11px] tracking-wide text-muted uppercase">
                <tr><th className="py-2 pr-3 font-medium">Asset</th><th className="pr-3 font-medium">Price</th><th className="pr-3 font-medium">Return</th><th className="pr-3 font-medium">Volatility</th><th className="pr-3 font-medium">Worst drop</th><th className="font-medium">Return ÷ vol</th></tr>
              </thead>
              <tbody>
                {rows.map((a) =>
                  a.error || !a.stats ? (
                    <tr key={a.symbol} className="border-t border-line"><td className="py-2 pr-3 font-medium">{a.symbol}</td><td colSpan={5} className="text-muted">{a.error ?? "Not enough history"}</td></tr>
                  ) : (
                    <tr key={a.symbol} className="border-t border-line">
                      <td className="py-2 pr-3 font-medium">{a.symbol} {a.demo && <Badge tone="warn">Demo</Badge>}</td>
                      <td className="pr-3">{price(a.price!)}</td>
                      <td className="pr-3"><Change value={a.stats.returnPct} /></td>
                      <td className="pr-3">{pct(a.stats.volatilityPct, false)}</td>
                      <td className="pr-3 text-down">{pct(a.stats.maxDrawdownPct)}</td>
                      <td>{a.stats.volatilityPct > 0 ? (a.stats.returnPct / a.stats.volatilityPct).toFixed(2) : "—"}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <Sources items={t.sources} />
          <Explain onAsk={onAsk} q={`Compare ${rows.map((r) => r.symbol).join(", ")} over ${range}. Which had the better risk-adjusted result and what are the trade-offs? Use the tools.`} />
        </>
      )}
    </div>
  );
}

function WhatIfTool({ onAsk }: { onAsk: (q: string) => void }) {
  const base = useAppState().baseCurrency;
  const [v, setV] = useState({ start: 5000, monthly: 300, years: 15, target: 100000 });
  const ok = [v.start, v.monthly, v.target].every((n) => Number.isFinite(n) && n >= 0) && v.years >= 1 && v.years <= 60;
  const data = ok ? projectionSeries(v.start, v.monthly, v.years) : null;
  const end = data?.[v.years];
  const field = (k: keyof typeof v, label: string, max?: number) => (
    <label className="text-xs text-muted">
      {label}
      <input type="number" min={k === "years" ? 1 : 0} max={max} step="any" value={Number.isFinite(v[k]) ? v[k] : ""} onChange={(e) => setV({ ...v, [k]: e.target.valueAsNumber })} className="mt-1" />
    </label>
  );
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {field("start", `Start (${base})`)}
        {field("monthly", `Monthly (${base})`)}
        {field("years", "Years", 60)}
        {field("target", `Target (${base})`)}
      </div>
      {data && end && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {SCENARIOS.map((s, i) => {
              const m = v.target > 0 ? monthsToGoal(v.start, v.monthly, s.rate, v.target) : null;
              return (
                <Stat key={s.id} label={`${s.label} · ${s.rate * 100}%`}>
                  {money(end.values[i], base, true)}
                  <span className="block text-[11px] font-normal text-muted">{m === null ? "Target not reached in 100y" : m === 0 ? "Target already met" : `Target in ${Math.floor(m / 12)}y ${m % 12}m`}</span>
                </Stat>
              );
            })}
          </div>
          <div className="mt-4"><ScenarioChart data={data} currency={base} /></div>
          <p className="mt-2 text-[11px] text-muted">You pay in {money(end.contributed, base)}. Real (after-inflation) returns, today&apos;s money. Illustrative, not a promise.</p>
          <Explain onAsk={onAsk} q={`I have ${money(v.start, base)} and can save ${money(v.monthly, base)} a month for ${v.years} years toward ${money(v.target, base)}. Run the projection and tell me practical ways to reach it sooner.`} />
        </>
      )}
    </div>
  );
}

function ConvertTool() {
  const base = useAppState().baseCurrency;
  const t = useTool<{ amount: number; from: string; to: string; converted: number; rate: number; updated: string }>();
  const [form, setForm] = useState({ amount: 1000, from: base, to: base === "USD" ? "EUR" : "USD" });
  const ccys = [...new Set([base, ...COMMON_CURRENCIES])];
  return (
    <div>
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => (e.preventDefault(), void t.run("convert_currency", form))}>
        <input type="number" min={0} step="any" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.valueAsNumber })} aria-label="Amount" className="max-w-36" />
        <select value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} aria-label="From" className="w-auto!">{ccys.map((c) => <option key={c}>{c}</option>)}</select>
        <button type="button" className="px-1 text-muted hover:text-text" aria-label="Swap currencies" onClick={() => setForm({ ...form, from: form.to, to: form.from })}>⇄</button>
        <select value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} aria-label="To" className="w-auto!">{ccys.map((c) => <option key={c}>{c}</option>)}</select>
        <Button type="submit" disabled={t.busy}>Convert</Button>
      </form>
      <Err msg={t.error} />
      {t.data && (
        <div className="mt-4">
          <p className="text-2xl font-semibold tabular-nums">{money(t.data.converted, t.data.to)}</p>
          <p className="text-sm text-muted">{money(t.data.amount, t.data.from)} · 1 {t.data.from} = {t.data.rate.toPrecision(5)} {t.data.to}</p>
          <Sources items={t.sources} />
        </div>
      )}
    </div>
  );
}

function EconomyTool({ onAsk }: { onAsk: (q: string) => void }) {
  const t = useTool<{ indicators: Indicator[] }>();
  const list = t.data?.indicators ?? [];
  return (
    <div>
      {!list.length && <Button onClick={() => void t.run("get_economy", {})} disabled={t.busy}>{t.busy ? "Loading…" : "Load latest US data"}</Button>}
      <Err msg={t.error} />
      {list.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {list.map((i) => (
              <Stat key={i.id} label={i.label}>
                {i.value.toFixed(2)}%
                <span className="block text-[11px] font-normal text-muted">{i.demo ? "Demo" : `as of ${i.asOf}`}</span>
              </Stat>
            ))}
          </div>
          <Sources items={t.sources} />
          <Explain onAsk={onAsk} q="What do today's inflation, interest rates and unemployment mean for my savings, debt and investments? Use the tools." />
        </>
      )}
    </div>
  );
}

function XrayTool({ onAsk }: { onAsk: (q: string) => void }) {
  const { xray, loading, demo } = useFinances();
  if (!xray) return <p className="text-sm text-muted">Add holdings in Wealth to get an X-ray of your portfolio: liquidity, currency exposure, concentration and debt.</p>;
  if (loading && xray.assets === 0) return <Skeleton className="h-24 w-full" />;
  const c = xray.currency;
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Net worth">{money(xray.netWorth, c, true)}</Stat>
        <Stat label="Liquid" hint="Cash, listed securities, crypto and gold">{Math.round(xray.liquidPct)}%</Stat>
        <Stat label="Debt ÷ assets">{xray.debtToAssetsPct === null ? "—" : `${Math.round(xray.debtToAssetsPct)}%`}</Stat>
        <Stat label="Unrealised">{xray.unrealised ? <Change value={xray.unrealised.pct} /> : "—"}</Stat>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Bars title="Allocation" rows={xray.categories.map((x) => ({ label: CATEGORY_LABEL[x.category], share: x.share }))} />
        <Bars title="Currency exposure" rows={xray.currencyExposure.map((x) => ({ label: x.currency, share: x.share }))} />
      </div>
      {xray.flags.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {xray.flags.map((f) => <li key={f} className="flex gap-2"><span className="text-warn">●</span>{f}</li>)}
        </ul>
      )}
      <p className="mt-3 text-[11px] text-muted">Computed on this device from your data{demo ? " · some prices are demo data" : ""}. Nothing is uploaded.</p>
      <Explain onAsk={onAsk} q="Review my portfolio X-ray. What are the 3 most useful things I could do, in order? Use my finances." />
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; share: number }[] }) {
  return (
    <div className="rounded-lg bg-panel-2 p-3">
      <p className="mb-2 text-[11px] tracking-wide text-muted uppercase">{title}</p>
      {rows.slice(0, 6).map((r) => (
        <div key={r.label} className="mb-1.5 text-xs">
          <div className="flex justify-between"><span>{r.label}</span><span className="tabular-nums">{Math.round(r.share * 100)}%</span></div>
          <div className="mt-0.5 h-1.5 rounded bg-line"><div className="h-1.5 rounded bg-accent" style={{ width: `${Math.max(2, r.share * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

/** Real-data tools that work without AI. “Explain with AI” hands the result to the chat. */
export function QuickTools({ onAsk }: { onAsk: (q: string, withFinances?: boolean) => void }) {
  const [tool, setTool] = useState<ToolId | null>(null);
  const ask = (q: string) => onAsk(q, tool === "xray");
  return (
    <section className="rounded-2xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium tracking-wide text-muted uppercase">Quick tools</span>
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTool(tool === t.id ? null : t.id)}
            aria-pressed={tool === t.id}
            className={`rounded-full border px-3 py-1 text-sm transition ${tool === t.id ? "border-accent bg-accent/10 text-accent" : "border-line hover:border-accent/50"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tool && (
        <div className="mt-4 border-t border-line pt-4">
          {tool === "xray" && <XrayTool onAsk={ask} />}
          {tool === "stress" && <StressTest embedded />}
          {tool === "analyze" && <AnalyzeTool onAsk={ask} />}
          {tool === "compare" && <CompareTool onAsk={ask} />}
          {tool === "whatif" && <WhatIfTool onAsk={ask} />}
          {tool === "convert" && <ConvertTool />}
          {tool === "economy" && <EconomyTool onAsk={ask} />}
        </div>
      )}
    </section>
  );
}
