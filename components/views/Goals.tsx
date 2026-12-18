"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ScenarioChart } from "../ScenarioChart";
import { Badge, Button, Card, PageHeader, Skeleton } from "../ui";
import { money } from "@/lib/format";
import { usePortfolio } from "@/lib/hooks";
import { SCENARIOS, addMonths, futureValue, monthLabel, monthsToGoal, monthsUntil, projectionSeries, requiredMonthly } from "@/lib/planning";
import { actions, useAppState, useHydrated } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { useNow } from "@/lib/useNow";

const TEMPLATES = [
  { name: "Emergency fund", years: 1, track: false, hint: "3–6 months of essential spending" },
  { name: "Home deposit", years: 5, track: false, hint: "Deposit plus buying costs" },
  { name: "Financial independence", years: 20, track: true, hint: "Tracks your whole net worth" },
];

const BALANCED = SCENARIOS[1];

function Explorer({ start, currency }: { start: number; currency: string }) {
  const [initial, setInitial] = useState(start > 0 ? Math.round(start) : 10_000);
  const [monthly, setMonthly] = useState(500);
  const [years, setYears] = useState(20);
  const data = projectionSeries(initial, monthly, years);
  const num = (v: string) => Math.max(0, Math.min(1e12, Number(v) || 0));

  return (
    <Card title="Growth explorer">
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <label className="text-sm">
          <span className="mb-1.5 block text-muted">Starting amount ({currency})</span>
          <input type="number" min="0" inputMode="decimal" value={initial} onChange={(e) => setInitial(num(e.target.value))} className="sensitive" />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block text-muted">Monthly saving</span>
          <input type="number" min="0" inputMode="decimal" value={monthly} onChange={(e) => setMonthly(num(e.target.value))} />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block text-muted">Years: {years}</span>
          <input type="range" min="1" max="40" value={years} onChange={(e) => setYears(Number(e.target.value))} className="border-0! bg-transparent! px-0! accent-[var(--color-accent)]" />
        </label>
      </div>
      <ScenarioChart data={data} currency={currency} />
      <p className="mt-4 text-xs leading-relaxed text-muted">
        In today&apos;s money, using illustrative real (after-inflation) annual returns of {SCENARIOS.map((s) => `${s.rate * 100}% ${s.label.toLowerCase()}`).join(", ")}.
        Real markets are volatile and returns are not guaranteed; the gap between the dashed line and the curves is compounding.
      </p>
    </Card>
  );
}

function GoalForm({ initial, onDone, today }: { initial?: Goal; onDone: () => void; today: string }) {
  const [track, setTrack] = useState(initial?.trackNetWorth ?? false);
  const [error, setError] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const target = Number(f.get("target"));
    const saved = Number(f.get("saved") || 0);
    const monthly = Number(f.get("monthly") || 0);
    const deadline = String(f.get("deadline") ?? "");
    if (!name) return setError("Name your goal.");
    if (!Number.isFinite(target) || target <= 0) return setError("Target must be greater than zero.");
    if (![saved, monthly].every((n) => Number.isFinite(n) && n >= 0)) return setError("Amounts can't be negative.");
    if (!/^\d{4}-\d{2}$/.test(deadline) || monthsUntil(today, deadline) < 1) return setError("Pick a target month in the future.");
    actions.upsertGoal({ id: initial?.id ?? crypto.randomUUID(), name: name.slice(0, 60), target, saved, trackNetWorth: track, monthly, deadline, createdAt: initial?.createdAt ?? new Date().toISOString() });
    onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm sm:col-span-2">
          <span className="mb-1.5 block text-muted">Goal</span>
          <input name="name" defaultValue={initial?.name} maxLength={60} placeholder="e.g. Home deposit" autoFocus />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block text-muted">Target month</span>
          <input name="deadline" type="month" min={addMonths(today, 1)} defaultValue={initial?.deadline ?? addMonths(today, 36)} />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block text-muted">Target amount</span>
          <input name="target" type="number" step="any" min="0" inputMode="decimal" defaultValue={initial?.target} />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block text-muted">Already saved</span>
          <input name="saved" type="number" step="any" min="0" inputMode="decimal" defaultValue={initial?.saved ?? 0} disabled={track} />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block text-muted">Monthly contribution</span>
          <input name="monthly" type="number" step="any" min="0" inputMode="decimal" defaultValue={initial?.monthly ?? 0} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="w-auto!" checked={track} onChange={(e) => setTrack(e.target.checked)} />
        Measure progress with my whole net worth (for financial independence or retirement)
      </label>
      {error && (
        <p role="alert" className="text-sm text-down">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit">{initial ? "Save goal" : "Add goal"}</Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function GoalCard({ goal, netWorth, currency, today, onEdit }: { goal: Goal; netWorth: number; currency: string; today: string; onEdit: () => void }) {
  const current = goal.trackNetWorth ? Math.max(0, netWorth) : goal.saved;
  const left = monthsUntil(today, goal.deadline);
  const share = Math.min(1, current / goal.target);
  const projected = futureValue(current, goal.monthly, BALANCED.rate, Math.max(0, left));
  const onTrack = projected >= goal.target;
  const need = requiredMonthly(current, BALANCED.rate, goal.target, Math.max(1, left));
  const ask = `I'm saving for "${goal.name}": ${money(current, currency, true)} of ${money(goal.target, currency, true)} by ${monthLabel(goal.deadline)}, adding ${money(goal.monthly, currency, true)} a month. Explain the trade-offs between saving more, extending the timeline and taking more investment risk.`;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{goal.name}</h3>
          <p className="text-xs text-muted">
            By {monthLabel(goal.deadline)} · {left} months left{goal.trackNetWorth && " · tracks net worth"}
          </p>
        </div>
        {current >= goal.target ? <Badge tone="accent">Reached</Badge> : onTrack ? <Badge tone="accent">On track</Badge> : <Badge tone="warn">Behind plan</Badge>}
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-panel-2">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${share * 100}%` }} />
      </div>
      <p className="sensitive mt-2 text-sm tabular">
        {money(current, currency, true)} <span className="text-muted">of {money(goal.target, currency, true)} · {Math.round(share * 100)}%</span>
      </p>
      <dl className="sensitive mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
        {SCENARIOS.map((s) => {
          const m = monthsToGoal(current, goal.monthly, s.rate, goal.target);
          return (
            <div key={s.id} className="rounded-xl bg-panel-2 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                {s.label} ({s.rate * 100}%)
              </dt>
              <dd className="mt-0.5 tabular">{m === null ? "Not within 100 yrs" : m === 0 ? "Reached" : `Reached ${monthLabel(addMonths(today, m))}`}</dd>
            </div>
          );
        })}
      </dl>
      {!onTrack && current < goal.target && (
        <p className="sensitive mt-3 text-sm">
          To arrive on time at a balanced return, save about <strong className="tabular">{money(Math.ceil(need), currency, true)}</strong> a month
          {goal.monthly > 0 && <span className="text-muted"> (now {money(goal.monthly, currency, true)})</span>}.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={onEdit}>
          Edit
        </Button>
        <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={() => confirm(`Delete goal “${goal.name}”?`) && actions.removeGoal(goal.id)}>
          Delete
        </Button>
        <Link href={`/companion?q=${encodeURIComponent(ask)}`} className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium hover:bg-panel-2">
          Talk it through with AI
        </Link>
      </div>
    </Card>
  );
}

export function Goals() {
  const s = useAppState();
  const hydrated = useHydrated();
  const now = useNow();
  const { nw, loading } = usePortfolio();
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";

  return (
    <>
      <PageHeader
        title="Goals"
        subtitle="See what your saving can become, and whether each goal is on track."
        action={hydrated && !editing && <Button onClick={() => setEditing("new")}>Add goal</Button>}
      />
      {!hydrated || !today ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="space-y-5">
          {editing && (
            <Card title={editing === "new" ? `New goal (${s.baseCurrency})` : `Edit ${editing.name}`}>
              <GoalForm key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? undefined : editing} today={today} onDone={() => setEditing(null)} />
            </Card>
          )}
          {s.goals.length === 0 && !editing ? (
            <Card title="Start with a goal — or add your own">
              <div className="grid gap-3 sm:grid-cols-3">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.name}
                    onClick={() => {
                      const g: Goal = { id: crypto.randomUUID(), name: t.name, target: t.track ? 500_000 : t.years === 1 ? 10_000 : 60_000, saved: 0, trackNetWorth: t.track, monthly: 500, deadline: addMonths(today, t.years * 12), createdAt: new Date().toISOString() };
                      setEditing(g);
                    }}
                    className="rounded-xl border border-line p-4 text-left transition hover:border-accent/50"
                  >
                    <p className="font-medium">{t.name}</p>
                    <p className="mt-1 text-xs text-muted">{t.hint}</p>
                  </button>
                ))}
              </div>
            </Card>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {s.goals.map((g) => (
                <GoalCard key={g.id} goal={g} netWorth={nw.total} currency={s.baseCurrency} today={today} onEdit={() => setEditing(g)} />
              ))}
            </div>
          )}
          {loading ? <Skeleton className="h-80" /> : <Explorer start={nw.total} currency={s.baseCurrency} />}
        </div>
      )}
    </>
  );
}
