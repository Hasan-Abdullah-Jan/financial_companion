"use client";

import { useState } from "react";
import { AssetForm } from "../AssetForm";
import { CsvImport } from "../CsvImport";
import { StressTest } from "../health/StressTest";
import { NetWorthCard } from "../NetWorthCard";
import { Badge, Button, Card, DataBadge, Empty, PageHeader, Skeleton } from "../ui";
import { COMMON_CURRENCIES, money, pct } from "@/lib/format";
import { useDailySnapshot, usePortfolio } from "@/lib/hooks";
import { actions, useAppState, useHydrated } from "@/lib/store";
import { CATEGORY_LABEL, type Asset } from "@/lib/types";

const SAMPLE = (): Asset[] => {
  const at = new Date().toISOString();
  const id = () => crypto.randomUUID();
  return [
    { id: id(), name: "Emergency fund", category: "cash", currency: "USD", value: 12000, updatedAt: at },
    { id: id(), name: "Apple shares", category: "stocks", currency: "USD", symbol: "AAPL", quantity: 25, costBasis: 4200, updatedAt: at },
    { id: id(), name: "S&P 500 ETF", category: "stocks", currency: "USD", symbol: "SPY", quantity: 10, costBasis: 6100, updatedAt: at },
    { id: id(), name: "Gold coins", category: "gold", currency: "USD", symbol: "XAU/USD", quantity: 3, updatedAt: at },
    { id: id(), name: "Bitcoin", category: "crypto", currency: "USD", symbol: "BTC/USD", quantity: 0.05, updatedAt: at },
    { id: id(), name: "Apartment", category: "property", currency: "USD", value: 180000, updatedAt: at },
    { id: id(), name: "Mortgage", category: "debt", currency: "USD", value: 95000, updatedAt: at },
  ];
};

export function Wealth() {
  const s = useAppState();
  const hydrated = useHydrated();
  const { nw, loading, demo, fxError } = usePortfolio();
  useDailySnapshot(nw, loading || demo, s.assets.length > 0);
  const [editing, setEditing] = useState<Asset | "new" | null>(null);
  const [importing, setImporting] = useState(false);

  const save = (a: Asset) => {
    actions.upsertAsset(a);
    setEditing(null);
  };

  return (
    <>
      <PageHeader
        title="Wealth"
        subtitle="Everything you own and owe, in one currency. Stored privately on this device."
        action={
          <div className="flex items-center gap-2">
            <label className="text-sm text-muted" htmlFor="base">
              Base currency
            </label>
            <select id="base" className="w-24" value={s.baseCurrency} onChange={(e) => actions.setBaseCurrency(e.target.value)}>
              {[...new Set([s.baseCurrency, ...COMMON_CURRENCIES])].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        }
      />
      <div className="space-y-5">
        <NetWorthCard nw={nw} history={s.history} loading={loading} hydrated={hydrated} />
        {fxError && nw.unpriced.length > 0 && <p className="text-sm text-warn">Exchange rates are unavailable, so holdings in other currencies are excluded for now.</p>}

        {editing && (
          <Card title={editing === "new" ? "New asset" : `Edit ${editing.name}`}>
            <AssetForm key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? undefined : editing} baseCurrency={s.baseCurrency} onSave={save} onCancel={() => setEditing(null)} />
          </Card>
        )}

        {importing && <CsvImport baseCurrency={s.baseCurrency} onClose={() => setImporting(false)} />}

        <Card
          title="Holdings"
          action={
            <div className="flex items-center gap-2">
              {s.assets.some((a) => a.symbol) && <DataBadge demo={demo} />}
              {!importing && (
                <Button variant="ghost" onClick={() => setImporting(true)}>
                  Import CSV
                </Button>
              )}
              {!editing && <Button onClick={() => setEditing("new")}>Add asset</Button>}
            </div>
          }
        >
          {!hydrated ? (
            <Skeleton className="h-24" />
          ) : s.assets.length === 0 ? (
            <Empty title="No assets yet">
              <p>Add bank balances, property, gold, stocks, crypto or loans — in any currency.</p>
              <Button variant="ghost" className="mt-4" onClick={() => SAMPLE().forEach(actions.upsertAsset)}>
                Load a sample portfolio
              </Button>
            </Empty>
          ) : (
            <ul className="divide-y divide-line">
              {s.assets.map((a) => {
                const v = nw.perAsset[a.id];
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{a.name}</p>
                      <p className="sensitive text-xs text-muted">
                        {CATEGORY_LABEL[a.category]}
                        {a.symbol ? ` · ${a.quantity} × ${a.symbol}` : ` · ${money(a.value ?? 0, a.currency)}`}
                      </p>
                    </div>
                    <div className="sensitive text-right tabular">
                      {v === null || v === undefined ? (
                        <Badge tone="warn">{loading ? "Pricing…" : "Unpriced"}</Badge>
                      ) : (
                        <>
                          <p className={a.category === "debt" ? "text-down" : ""}>
                            {a.category === "debt" ? "−" : ""}
                            {money(Math.abs(v), s.baseCurrency)}
                          </p>
                          {nw.gains[a.id] && (
                            <p className={`text-xs ${nw.gains[a.id].gain >= 0 ? "text-up" : "text-down"}`}>
                              {nw.gains[a.id].gain >= 0 ? "+" : "−"}
                              {money(Math.abs(nw.gains[a.id].gain), s.baseCurrency, true)} ({pct(nw.gains[a.id].pct)})
                            </p>
                          )}
                        </>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={() => setEditing(a)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        className="px-2.5 py-1 text-xs"
                        onClick={() => confirm(`Remove “${a.name}”?`) && actions.removeAsset(a.id)}
                        aria-label={`Remove ${a.name}`}
                      >
                        Remove
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        {hydrated && s.assets.length > 0 && <StressTest />}
      </div>
    </>
  );
}
