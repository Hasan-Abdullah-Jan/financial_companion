import { LogoMark } from "../Logo";

/** A static, clearly labelled illustration of the app with sample data (no real user, no real figures). */
export function ProductPreview() {
  const ring = 2 * Math.PI * 34;
  return (
    <div className="relative mx-auto max-w-5xl text-left" aria-label="Illustration of the app with sample data" role="img">
      <div className="absolute -inset-x-10 -top-10 -bottom-6 -z-10 rounded-[40px] bg-[radial-gradient(closest-side,rgb(61_220_151/0.16),transparent)] blur-2xl" />
      <div className="surface overflow-hidden rounded-2xl border border-white/10">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 flex items-center gap-1.5 text-[11px] text-muted">
            <LogoMark size={14} /> Overview
          </span>
          <span className="ml-auto rounded-full border border-warn/30 px-2 py-0.5 text-[10px] text-warn">Sample data</span>
        </div>
        <div className="grid gap-4 p-4 md:grid-cols-5 md:p-6">
          <div className="rounded-xl border border-line bg-ink/40 p-5 md:col-span-3">
            <p className="text-xs text-muted">Net worth</p>
            <p className="mt-1 text-4xl font-semibold tracking-[-0.035em] tabular">
              $248,310<span className="text-xl text-muted">.52</span>
            </p>
            <p className="mt-2 text-xs">
              <span className="rounded-full bg-up/10 px-2 py-0.5 text-up">▲ $6.2K · +2.56%</span> <span className="text-muted">past 1M</span>
            </p>
            <svg viewBox="0 0 300 80" className="mt-4 h-20 w-full" preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id="pv-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#3ddc97" stopOpacity="0.3" />
                  <stop offset="1" stopColor="#3ddc97" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 62 C30 58 45 66 70 52 S110 40 135 46 175 30 200 34 250 14 300 10 L300 80 L0 80Z" fill="url(#pv-fill)" />
              <path d="M0 62 C30 58 45 66 70 52 S110 40 135 46 175 30 200 34 250 14 300 10" fill="none" stroke="#3ddc97" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="mt-4 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
              {[
                ["#3ddc97", 38],
                ["#5b8def", 27],
                ["#f5c451", 14],
                ["#c084fc", 12],
                ["#ff9f6b", 9],
              ].map(([c, w]) => (
                <span key={c as string} className="rounded-full" style={{ width: `${w}%`, background: c as string }} />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-ink/40 p-5 md:col-span-2">
            <div className="flex items-center gap-4">
              <svg width="84" height="84" className="-rotate-90" aria-hidden>
                <circle cx="42" cy="42" r="34" fill="none" stroke="#1f2732" strokeWidth="8" />
                <circle cx="42" cy="42" r="34" fill="none" stroke="#7bd88f" strokeWidth="8" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * 0.26} />
              </svg>
              <div>
                <p className="text-3xl font-semibold tabular">74</p>
                <p className="text-xs text-muted">Health · Solid</p>
              </div>
            </div>
            <p className="mt-4 text-[10px] tracking-widest text-muted uppercase">Next moves</p>
            {[
              ["Build a 6-month safety net", "+9"],
              ["Lift savings rate to 20%", "+6"],
              ["Stress-test your crypto", "+4"],
            ].map(([t, p]) => (
              <div key={t} className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-xs">
                {t}
                <span className="rounded-full bg-accent/10 px-1.5 text-[10px] text-accent">{p} pts</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="anim-float surface absolute -right-2 -bottom-10 hidden w-80 rounded-2xl border border-white/10 p-4 text-xs md:block lg:-right-10">
        <p className="ml-auto w-fit rounded-xl rounded-br-sm bg-panel-2 px-3 py-2">Can I afford a $30k car in 2 years?</p>
        <p className="mt-3 text-[10px] text-muted">✓ Reviewed your finances · ✓ Ran projections</p>
        <p className="mt-1.5 leading-relaxed">
          <strong>Yes, without touching your safety net</strong> — saving $1,180/month gets you there by Dec 2028.
        </p>
        <div className="mt-2 flex items-center justify-between rounded-lg border border-accent/40 bg-accent/5 px-2.5 py-2">
          <span>New goal “Car” · $30K</span>
          <span className="rounded-md bg-accent px-2 py-0.5 font-medium text-accent-ink">Confirm</span>
        </div>
      </div>
    </div>
  );
}
