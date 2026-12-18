"use client";

import { DataBadge, Empty, Skeleton } from "./ui";
import { shortDate } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import type { Indicator } from "@/lib/types";

export function Indicators() {
  const { data, error, loading } = useFetch<{ indicators: Indicator[] }>("/api/macro");
  if (loading) return <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>;
  if (error || !data) return <Empty title="Economic data unavailable">{error}</Empty>;
  return (
    <div>
      <div className="mb-2 flex justify-end">
        <DataBadge demo={data.indicators.some((i) => i.demo)} />
      </div>
      <dl className="grid grid-cols-2 gap-3">
        {data.indicators.map((i) => (
          <div key={i.id} className="rounded-xl bg-panel-2 p-3">
            <dt className="text-xs text-muted">{i.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular">
              {i.value.toFixed(2)}
              {i.unit}
            </dd>
            <dd className="text-[11px] text-muted">{shortDate(i.asOf)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
