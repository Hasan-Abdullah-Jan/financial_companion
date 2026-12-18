"use client";

import { Badge, Card, Skeleton } from "./ui";
import { buildBrief } from "@/lib/brief";
import { useQuotes } from "@/lib/hooks";
import { useAppState } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import type { NetWorth } from "@/lib/wealth";

const DOT = { up: "bg-up", down: "bg-down", neutral: "bg-muted" } as const;

export function DailyBrief({ nw, loading }: { nw: NetWorth; loading: boolean }) {
  const s = useAppState();
  const now = useNow();
  const quotes = useQuotes([...s.watchlist, ...s.alerts.map((a) => a.symbol)]);
  const ready = now > 0 && !loading && !quotes.loading;
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const items = ready
    ? buildBrief({ today, nw, hasAssets: s.assets.length > 0, history: s.history, watchlist: s.watchlist, quotes: quotes.map, alerts: s.alerts, goals: s.goals })
    : [];
  const title = now ? new Date(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "Today";

  return (
    <Card title={`Your brief · ${title}`} action={quotes.live === false && <Badge tone="warn">Demo prices</Badge>}>
      {!ready ? (
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : !items.length ? (
        <p className="text-sm text-muted">Add assets, a watchlist or a goal and your daily brief appears here.</p>
      ) : (
        <ul className="space-y-2.5 text-sm">
          {items.map((i) => (
            <li key={i.text} className="flex gap-2.5">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[i.tone]}`} />
              <span className={i.sensitive ? "sensitive" : ""}>{i.text}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
