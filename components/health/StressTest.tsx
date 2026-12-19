"use client";

import Link from "next/link";
import { useState } from "react";
import { money, pct } from "@/lib/format";
import { useAppState } from "@/lib/store";
import { SCENARIOS, applyShock, runway, type Shock } from "@/lib/stress";
import { useFinances } from "@/lib/useFinances";
import { ask } from "../companion/AskPanel";
import { CountUp } from "../motion";
import { Button } from "../ui";

const SLIDERS: { key: keyof Shock; label: string }[] = [
  { key: "stocks", label: "Stocks & funds" },
  { key: "crypto", label: "Crypto" },
  { key: "property", label: "Property" },
  { key: "gold", label: "Gold" },
  { key: "fx", label: "Your currency" },
];

/** “What happens to me if…”: shocks applied to the user's own holdings. */
export function StressTest({ embedded = false }: { embedded?: boolean }) {
  const s = useAppState();
  const { stressItems, cash, liquid } = useFinances();
  const [id, setId] = useState(SCENARIOS[0].id);
  const [custom, setCustom] = useState<Shock>({ stocks: -0.3, crypto: -0.5, property: -0.1, gold: 0, fx: 0 });
  const base = s.baseCurrency;

  if (!stressItems.length)
    return (
      <p className="text-sm text-muted">
        Add your holdings in{" "}
        <Link href="/wealth" className="text-accent hover:underline">
          Wealth
        </Link>{" "}
        to see how a crash, a crypto winter or a currency shock would hit you.
      </p>
    );

  const scenario = SCENARIOS.find((x) => x.id === id);
  const shock = scenario ? scenario.shock : custom;
  const r = applyShock(stressItems, shock, base);
  const rw = runway(cash, liquid, s.profile.spending);
  const lossShare = r.before > 0 ? Math.min(1, Math.abs(Math.min(0, r.change)) / r.before) : 0;
  const label = scenario?.label ?? "My scenario";

  return (
    <div className={embedded ? "" : "rounded-2xl border border-line bg-panel p-5"} id={embedded ? undefined : "stress"}>
      {!embedded && (
        <div className="mb-4">
          <h2 className="text-lg font-semibold tracking-tight">Stress test</h2>
          <p className="text-sm text-muted">What a bad year would do to everything you own. Illustrative shocks based on past episodes, not forecasts.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scenario">
        {[...SCENARIOS.map((x) => ({ id: x.id, label: x.label })), { id: "custom", label: "Build your own" }].map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={id === x.id}
            onClick={() => setId(x.id)}
            className={`rounded-full border px-3 py-1 text-sm transition ${id === x.id ? "border-accent bg-accent/10 text-accent" : "border-line text-muted hover:text-text"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      {scenario ? (
        <p className="mt-3 text-xs text-muted">{scenario.blurb}</p>
      ) : (
        <div className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {SLIDERS.map((sl) => (
            <label key={sl.key} className="text-xs">
              <span className="flex justify-between">
                <span className="text-muted">{sl.label}</span>
                <span className={`tabular ${(custom[sl.key] ?? 0) < 0 ? "text-down" : (custom[sl.key] ?? 0) > 0 ? "text-up" : ""}`}>{(custom[sl.key] ?? 0) > 0 ? "+" : (custom[sl.key] ?? 0) < 0 ? "−" : ""}{Math.abs(Math.round((custom[sl.key] ?? 0) * 100))}%</span>
              </span>
              <input
                type="range"
                min={-80}
                max={40}
                step={5}
                value={Math.round((custom[sl.key] ?? 0) * 100)}
                onChange={(e) => setCustom({ ...custom, [sl.key]: Number(e.target.value) / 100 })}
                className="mt-1 border-0! bg-transparent! p-0! accent-[#3ddc97]"
              />
            </label>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-xs text-muted">Net worth after “{label}”</p>
          <p className="sensitive mt-1 flex flex-wrap items-baseline gap-x-3 text-3xl font-semibold tracking-tight">
            <CountUp value={r.after} format={(n) => money(n, base)} />
            <span className={`text-base ${r.change < 0 ? "text-down" : r.change > 0 ? "text-up" : "text-muted"}`}>
              {r.change >= 0 ? "+" : "−"}
              {money(Math.abs(r.change), base, true)} ({pct(r.changePct)})
            </span>
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-2 rounded-full bg-accent transition-all duration-700" style={{ width: `${(1 - lossShare) * 100}%` }} />
          </div>
          <p className="sensitive mt-1 text-[11px] text-muted">From {money(r.before, base)} today</p>
        </div>
        <Button variant="ghost" onClick={() => ask(`Stress test, scenario “${label}”: my net worth would change by ${pct(r.changePct)}. Which holdings drive that, and what are sensible ways to make my finances more resilient? Use my finances.`, true)}>
          ✦ How do I protect myself?
        </Button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">Biggest hits</p>
          {r.hits.length ? (
            <ul className="space-y-1 text-sm">
              {r.hits.slice(0, 4).map((h) => (
                <li key={h.name} className="flex justify-between gap-3">
                  <span className="truncate">{h.name}</span>
                  <span className={`sensitive tabular ${h.change < 0 ? "text-down" : "text-up"}`}>
                    {h.change >= 0 ? "+" : "−"}
                    {money(Math.abs(h.change), base, true)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">None of your holdings are affected by this scenario.</p>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">If your income stopped</p>
          {rw ? (
            <p className="text-sm">
              Cash lasts <strong className="tabular">{rw.cashMonths.toFixed(1)} months</strong>; selling everything liquid stretches it to{" "}
              <strong className="tabular">{rw.liquidMonths.toFixed(1)} months</strong>.
            </p>
          ) : (
            <p className="text-sm text-muted">Add your monthly spending (Overview → Financial health) to see your runway.</p>
          )}
        </div>
      </div>
    </div>
  );
}
