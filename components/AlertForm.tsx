"use client";

import { useState, type FormEvent } from "react";
import { Button } from "./ui";
import { actions } from "@/lib/store";
import type { AlertKind } from "@/lib/types";
import { normalizeSymbol } from "@/lib/validate";

export function AlertForm({ symbol: fixed, onDone }: { symbol?: string; onDone?: () => void }) {
  const [kind, setKind] = useState<AlertKind>("above");
  const [error, setError] = useState("");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const symbol = fixed ?? normalizeSymbol(f.get("symbol"));
    const threshold = Number(f.get("threshold"));
    if (!symbol) return setError("Enter a valid symbol.");
    if (!Number.isFinite(threshold) || threshold <= 0) return setError("Enter a number greater than zero.");
    actions.addAlert({ id: crypto.randomUUID(), symbol, kind, threshold, active: true, createdAt: new Date().toISOString() });
    if (typeof Notification !== "undefined" && Notification.permission === "default") void Notification.requestPermission();
    e.currentTarget.reset();
    setError("");
    onDone?.();
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3" noValidate>
      {!fixed && (
        <label className="w-36 text-sm">
          <span className="mb-1.5 block text-muted">Symbol</span>
          <input name="symbol" placeholder="AAPL" autoCapitalize="characters" />
        </label>
      )}
      <label className="w-44 text-sm">
        <span className="mb-1.5 block text-muted">Condition</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as AlertKind)}>
          <option value="above">Price rises above</option>
          <option value="below">Price falls below</option>
          <option value="move">Daily move exceeds ±%</option>
        </select>
      </label>
      <label className="w-32 text-sm">
        <span className="mb-1.5 block text-muted">{kind === "move" ? "Percent" : "Price"}</span>
        <input name="threshold" type="number" step="any" min="0" inputMode="decimal" />
      </label>
      <Button type="submit">Create alert</Button>
      {error && (
        <p role="alert" className="w-full text-sm text-down">
          {error}
        </p>
      )}
    </form>
  );
}
