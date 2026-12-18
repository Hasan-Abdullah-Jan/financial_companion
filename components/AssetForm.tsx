"use client";

import { useState, type FormEvent } from "react";
import { Button } from "./ui";
import { COMMON_CURRENCIES } from "@/lib/format";
import { ASSET_CATEGORIES, CATEGORY_LABEL, type Asset, type AssetCategory } from "@/lib/types";
import { isCurrency, normalizeSymbol } from "@/lib/validate";

const HINT: Partial<Record<AssetCategory, string>> = {
  stocks: "e.g. AAPL, VOO, RELIANCE:NSE",
  crypto: "e.g. BTC/USD, ETH/USD",
  gold: "XAU/USD (quantity in troy ounces)",
};

export function AssetForm({ initial, baseCurrency, onSave, onCancel }: { initial?: Asset; baseCurrency: string; onSave: (a: Asset) => void; onCancel: () => void }) {
  const [category, setCategory] = useState<AssetCategory>(initial?.category ?? "cash");
  const [mode, setMode] = useState<"manual" | "live">(initial?.symbol ? "live" : "manual");
  const [error, setError] = useState("");
  const liveAllowed = category === "stocks" || category === "crypto" || category === "gold";
  const live = liveAllowed && mode === "live";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const currency = String(f.get("currency") ?? "").toUpperCase();
    if (!name) return setError("Give this asset a name.");
    if (!isCurrency(currency)) return setError("Choose a valid 3-letter currency.");
    const costRaw = String(f.get("costBasis") ?? "").trim();
    const costBasis = costRaw ? Number(costRaw) : undefined;
    if (costBasis !== undefined && (!Number.isFinite(costBasis) || costBasis <= 0)) return setError("Total cost must be greater than zero, or left empty.");
    const base = { id: initial?.id ?? crypto.randomUUID(), name: name.slice(0, 80), category, currency, costBasis: category === "debt" ? undefined : costBasis, updatedAt: new Date().toISOString() };
    if (live) {
      const symbol = normalizeSymbol(f.get("symbol"));
      const quantity = Number(f.get("quantity"));
      if (!symbol) return setError("Enter a valid market symbol.");
      if (!Number.isFinite(quantity) || quantity <= 0) return setError("Quantity must be greater than zero.");
      onSave({ ...base, symbol, quantity });
    } else {
      const value = Number(f.get("value"));
      if (!Number.isFinite(value) || value < 0) return setError("Enter a value of zero or more.");
      onSave({ ...base, value });
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block text-muted">Name</span>
          <input name="name" defaultValue={initial?.name} placeholder="e.g. Emergency fund" maxLength={80} required autoFocus />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-muted">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as AssetCategory)}>
            {ASSET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {liveAllowed && (
        <div className="inline-flex rounded-lg border border-line p-1 text-sm" role="radiogroup" aria-label="Valuation">
          {(["live", "manual"] as const).map((m) => (
            <button
              type="button"
              role="radio"
              aria-checked={mode === m}
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1 ${mode === m ? "bg-panel-2 text-text" : "text-muted"}`}
            >
              {m === "live" ? "Live price" : "Manual value"}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {live ? (
          <>
            <label className="block text-sm">
              <span className="mb-1.5 block text-muted">Symbol</span>
              <input name="symbol" defaultValue={initial?.symbol ?? (category === "gold" ? "XAU/USD" : "")} placeholder={HINT[category]} autoCapitalize="characters" />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block text-muted">Quantity</span>
              <input name="quantity" type="number" step="any" min="0" inputMode="decimal" defaultValue={initial?.quantity} />
            </label>
          </>
        ) : (
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1.5 block text-muted">{category === "debt" ? "Amount owed" : "Current value"}</span>
            <input name="value" type="number" step="any" min="0" inputMode="decimal" defaultValue={initial?.value} />
          </label>
        )}
        <label className="block text-sm">
          <span className="mb-1.5 block text-muted">Currency</span>
          <input name="currency" list="currencies" defaultValue={initial?.currency ?? baseCurrency} maxLength={3} autoCapitalize="characters" />
          <datalist id="currencies">
            {COMMON_CURRENCIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
      </div>
      {category !== "debt" && (
        <label className="block text-sm sm:w-1/3">
          <span className="mb-1.5 block text-muted">Total cost (optional, in this currency)</span>
          <input name="costBasis" type="number" step="any" min="0" inputMode="decimal" defaultValue={initial?.costBasis} placeholder="Shows gain or loss" />
        </label>
      )}
      {live && <p className="text-xs text-muted">Live holdings are valued in the market&apos;s quote currency and converted to your base currency.</p>}
      {error && (
        <p role="alert" className="text-sm text-down">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit">{initial ? "Save changes" : "Add asset"}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
