"use client";

import { useState } from "react";
import { actions, useAppState } from "@/lib/store";
import { toast } from "@/lib/toast";
import { Button } from "../ui";

/** Two numbers — monthly take-home income and spending — that unlock most of the health score. */
export function ProfileEditor({ onDone, compact = false }: { onDone?: () => void; compact?: boolean }) {
  const s = useAppState();
  const [income, setIncome] = useState(s.profile.income?.toString() ?? "");
  const [spending, setSpending] = useState(s.profile.spending?.toString() ?? "");
  const [error, setError] = useState("");
  const parse = (v: string) => (v.trim() === "" ? null : Number(v));

  return (
    <form
      className={compact ? "" : "rounded-xl border border-line bg-panel-2 p-4"}
      onSubmit={(e) => {
        e.preventDefault();
        const i = parse(income);
        const sp = parse(spending);
        if ([i, sp].some((n) => n !== null && (!Number.isFinite(n) || n < 0))) return setError("Amounts must be zero or more.");
        actions.setProfile({ income: i, spending: sp });
        toast("Monthly budget saved — score updated");
        onDone?.();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-muted">Monthly take-home income ({s.baseCurrency})</span>
          <input type="number" min="0" step="any" inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. 4,500" autoFocus={!compact} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-muted">Typical monthly spending ({s.baseCurrency})</span>
          <input type="number" min="0" step="any" inputMode="decimal" value={spending} onChange={(e) => setSpending(e.target.value)} placeholder="Rent, bills, food, everything" />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-down">
          {error}
        </p>
      )}
      <div className="mt-3 flex items-center gap-2">
        <Button type="submit">Save</Button>
        {onDone && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
        <span className="ml-auto text-[11px] text-muted">Stays on this device.</span>
      </div>
    </form>
  );
}
