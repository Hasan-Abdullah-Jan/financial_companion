"use client";

import { useSyncExternalStore } from "react";
import { AlertForm } from "../AlertForm";
import { Badge, Button, Card, Empty, PageHeader, Skeleton } from "../ui";
import { alertLabel, isHit } from "@/lib/alerts";
import { price, shortDate } from "@/lib/format";
import { useQuotes } from "@/lib/hooks";
import { actions, useAppState, useHydrated } from "@/lib/store";

function usePermission(): NotificationPermission | "unsupported" | null {
  return useSyncExternalStore(
    () => () => {},
    () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission),
    () => null,
  );
}

export function Alerts() {
  const { alerts } = useAppState();
  const hydrated = useHydrated();
  const perm = usePermission();
  const { map } = useQuotes(alerts.map((a) => a.symbol));

  return (
    <>
      <PageHeader title="Smart alerts" subtitle="Get notified when an asset crosses a price or makes an unusual daily move." />
      <div className="space-y-5">
        <Card title="New alert">
          <AlertForm />
          {perm === "default" && (
            <p className="mt-4 text-sm text-muted">
              Enable browser notifications to be alerted while the app is open in a tab.{" "}
              <button className="text-accent hover:underline" onClick={() => void Notification.requestPermission().then(() => location.reload())}>
                Enable notifications
              </button>
            </p>
          )}
          {perm === "denied" && <p className="mt-4 text-sm text-warn">Notifications are blocked in your browser settings; alerts will show in-app only.</p>}
        </Card>
        <Card title="Your alerts">
          {!hydrated ? (
            <Skeleton className="h-20" />
          ) : !alerts.length ? (
            <Empty title="No alerts yet">Create one above, or from any asset page in Markets.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {alerts.map((a) => {
                const q = map[a.symbol];
                const hit = q ? isHit(a, q) : false;
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{alertLabel(a)}</p>
                      <p className="text-xs text-muted">
                        {q ? `Now ${price(q.price)} (${q.changePct.toFixed(2)}% today)` : "Fetching price…"}
                        {a.lastTriggeredAt && ` · last triggered ${shortDate(a.lastTriggeredAt)}`}
                      </p>
                    </div>
                    {!a.active ? <Badge>Paused</Badge> : hit ? <Badge tone="accent">Condition met</Badge> : <Badge>Watching</Badge>}
                    <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={() => actions.patchAlert(a.id, { active: !a.active })}>
                      {a.active ? "Pause" : "Resume"}
                    </Button>
                    <Button variant="ghost" className="px-2.5 py-1 text-xs" onClick={() => actions.removeAlert(a.id)} aria-label={`Delete alert: ${alertLabel(a)}`}>
                      Delete
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted">Alerts are checked every 2 minutes while the app is open in a browser tab, and each alert notifies at most once every 6 hours.</p>
        </Card>
      </div>
    </>
  );
}
