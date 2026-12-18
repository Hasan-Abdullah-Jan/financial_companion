"use client";

import { useId, useState } from "react";
import { price, shortDate } from "@/lib/format";
import type { SeriesPoint } from "@/lib/types";

/** Dependency-free responsive line chart with hover readout. */
export function LineChart({ points, height = 220, compact = false }: { points: SeriesPoint[]; height?: number; compact?: boolean }) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return <div style={{ height }} className="grid place-items-center text-sm text-muted">Not enough data</div>;

  const W = 600;
  const H = height;
  const pad = compact ? 2 : 8;
  const vals = points.map((p) => p.c);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const x = (i: number) => (i / (points.length - 1)) * W;
  const y = (v: number) => pad + (1 - (v - min) / span) * (H - pad * 2);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.c).toFixed(1)}`).join("");
  const up = vals[vals.length - 1] >= vals[0];
  const color = up ? "var(--color-up)" : "var(--color-down)";
  const h = hover !== null ? points[hover] : null;

  return (
    <div className="relative">
      {!compact && (
        <div className="mb-2 h-5 text-xs text-muted tabular">
          {h ? (
            <>
              <span className="text-text">{price(h.c)}</span> · {shortDate(h.t)}
            </>
          ) : (
            <>
              {shortDate(points[0].t)} – {shortDate(points[points.length - 1].t)}
            </>
          )}
        </div>
      )}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="block w-full touch-none"
        style={{ height }}
        role="img"
        aria-label={`Price chart, ${points.length} points, from ${price(vals[0])} to ${price(vals[vals.length - 1])}`}
        onPointerMove={
          compact
            ? undefined
            : (e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const i = Math.round(((e.clientX - r.left) / r.width) * (points.length - 1));
                setHover(Math.max(0, Math.min(points.length - 1, i)));
              }
        }
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line}L${W},${H}L0,${H}Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth={compact ? 1.5 : 2} vectorEffect="non-scaling-stroke" />
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke="var(--color-muted)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
    </div>
  );
}
