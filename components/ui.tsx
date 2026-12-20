import type { ButtonHTMLAttributes, ReactNode } from "react";
import { pct } from "@/lib/format";

export function Card({ title, action, children, className = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`surface rounded-2xl border border-line p-5 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-medium text-muted">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({ tone = "muted", children }: { tone?: "muted" | "accent" | "warn"; children: ReactNode }) {
  const c = { muted: "border-line text-muted", accent: "border-accent/40 text-accent", warn: "border-warn/40 text-warn" }[tone];
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${c}`}>{children}</span>;
}

export function DataBadge({ demo }: { demo: boolean | null }) {
  if (demo === null) return null;
  return demo ? <Badge tone="warn">Demo data</Badge> : <Badge tone="accent">Live</Badge>;
}

export function Change({ value, className = "" }: { value: number; className?: string }) {
  const tone = value > 0 ? "text-up" : value < 0 ? "text-down" : "text-muted";
  return <span className={`tabular ${tone} ${className}`}>{pct(value)}</span>;
}

export function Skeleton({ className = "h-5 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-panel-2 ${className}`} />;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-5 py-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const v = {
    primary: "btn-primary text-accent-ink hover:brightness-105",
    ghost: "border border-line text-text hover:bg-panel-2",
    danger: "border border-down/40 text-down hover:bg-down/10",
  }[variant];
  return (
    <button
      {...props}
      className={`press inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}
    >
      {children}
    </button>
  );
}
