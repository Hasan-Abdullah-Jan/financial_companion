"use client";

import Link from "next/link";
import { Badge, Change, Empty, Skeleton } from "./ui";
import { price } from "@/lib/format";
import { useQuotes } from "@/lib/hooks";

export function Watchlist({ symbols, limit }: { symbols: string[]; limit?: number }) {
  const { map, loading, data } = useQuotes(symbols);
  const list = limit ? symbols.slice(0, limit) : symbols;
  if (!symbols.length) return <Empty title="Your watchlist is empty">Search any stock, ETF, metal or crypto in Markets.</Empty>;
  const failed = new Map((data?.errors ?? []).map((e) => [e.symbol, e.error]));
  return (
    <div>
      <ul className="divide-y divide-line">
        {list.map((s) => {
          const q = map[s];
          return (
            <li key={s}>
              <Link href={`/markets?symbol=${encodeURIComponent(s)}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-medium">
                    {s}
                    {q?.demo && <Badge tone="warn">Demo</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted">{q?.name ?? failed.get(s) ?? ""}</p>
                </div>
                {q ? (
                  <div className="text-right">
                    <p className="tabular">{price(q.price)}</p>
                    <Change value={q.changePct} className="text-xs" />
                  </div>
                ) : loading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <span className="text-xs text-muted">Unavailable</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {Object.keys(map).length > 0 && (
        <p className="mt-2 text-[11px] text-muted">Prices: {[...new Set(Object.values(map).map((q) => q.source))].join(", ")}</p>
      )}
    </div>
  );
}
