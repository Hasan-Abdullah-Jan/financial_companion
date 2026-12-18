"use client";

import { useState } from "react";
import { money } from "@/lib/format";
import { SCENARIOS, projectionSeries } from "@/lib/planning";

/** Scenario fan chart: contributions (dashed) vs. three real-return scenarios. */
export function ScenarioChart({ data, currency }: { data: ReturnType<typeof projectionSeries>; currency: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = 240;
  const max = Math.max(1, ...data.map((d) => Math.max(d.contributed, ...d.values)));
  const x = (i: number) => (i / Math.max(1, data.length - 1)) * W;
  const y = (v: number) => H - 6 - (v / max) * (H - 12);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const h = data[hover ?? data.length - 1];

  return (
    <div>
      <div className="sensitive mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular">
        <span className="text-muted">Year {h.year}</span>
        {SCENARIOS.map((s, i) => (
          <span key={s.id} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
            {s.label} {money(h.values[i], currency, true)}
          </span>
        ))}
        <span className="text-muted">Paid in {money(h.contributed, currency, true)}</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="sensitive block w-full touch-none"
        style={{ height: H }}
        role="img"
        aria-label="Projected growth under cautious, balanced and optimistic scenarios"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHover(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left) / r.width) * (data.length - 1)))));
        }}
        onPointerLeave={() => setHover(null)}
      >
        <path d={path(data.map((d) => d.contributed))} fill="none" stroke="var(--color-muted)" strokeDasharray="4 4" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        {SCENARIOS.map((s, i) => (
          <path key={s.id} d={path(data.map((d) => d.values[i]))} fill="none" stroke={s.color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke="var(--color-muted)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
      </svg>
    </div>
  );
}
