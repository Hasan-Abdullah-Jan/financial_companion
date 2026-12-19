"use client";

import { useEffect, useRef, useState } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Animates from the previous value to `value` (ease-out, ~0.9s). Respects reduced motion. */
export function useCountUp(value: number, ms = 900): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = Number.isFinite(from.current) ? from.current : value;
    const dur = reduced() || !Number.isFinite(value) ? 0 : ms;
    let raf = 0;
    const tick = (t: number) => {
      const k = dur ? Math.min(1, (t - start) / dur) : 1;
      const v = a + (value - a) * (1 - Math.pow(1 - k, 3));
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value, ms]);
  return shown;
}

export function CountUp({ value, format, className = "" }: { value: number; format: (n: number) => string; className?: string }) {
  const v = useCountUp(value);
  return <span className={`tabular ${className}`}>{format(v)}</span>;
}

export const scoreColor = (s: number) => (s >= 80 ? "#3ddc97" : s >= 60 ? "#7bd88f" : s >= 40 ? "#f5c451" : "#ff6b6b");

/** Circular gauge for a 0–100 score. */
export function ScoreRing({ score, size = 148, label }: { score: number | null; size?: number; label?: string }) {
  const v = useCountUp(score ?? 0, 1100);
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  const color = score === null ? "#3a4452" : scoreColor(v);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={score === null ? "Health score not available yet" : `Health score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={9} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          style={{ filter: score === null ? undefined : `drop-shadow(0 0 10px ${color}55)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-4xl font-semibold tracking-tight tabular">{score === null ? "—" : Math.round(v)}</span>
        {label && <span className="text-[11px] text-muted">{label}</span>}
      </div>
    </div>
  );
}
