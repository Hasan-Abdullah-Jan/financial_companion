"use client";

import { useEffect, useRef, useState } from "react";
import { alertLabel, evaluateAlerts } from "@/lib/alerts";
import { price } from "@/lib/format";
import { useQuotes } from "@/lib/hooks";
import { actions, useAppState } from "@/lib/store";

/** Checks active alerts every 2 minutes while the app is open and notifies once per 6h per alert. */
export function AlertWatcher() {
  const { alerts } = useAppState();
  const symbols = alerts.filter((a) => a.active).map((a) => a.symbol);
  const { map } = useQuotes(symbols, 120_000);
  const [toasts, setToasts] = useState<{ id: string; text: string }[]>([]);
  const alertsRef = useRef(alerts);

  useEffect(() => {
    alertsRef.current = alerts;
  }, [alerts]);

  useEffect(() => {
    const now = Date.now();
    const fired = evaluateAlerts(alertsRef.current, map, now);
    if (!fired.length) return;
    const stamp = new Date(now).toISOString();
    const messages = fired.map((a) => ({ id: `${a.id}-${now}`, text: `${alertLabel(a)} — now ${price(map[a.symbol].price)}` }));
    for (const a of fired) actions.patchAlert(a.id, { lastTriggeredAt: stamp });
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      for (const m of messages) new Notification("Price alert", { body: m.text });
    }
    // Deferred so state updates happen outside the effect body.
    queueMicrotask(() => setToasts((t) => [...t, ...messages].slice(-4)));
  }, [map]);

  if (!toasts.length) return null;
  return (
    <div className="fixed right-4 bottom-20 z-30 flex w-80 flex-col gap-2 md:bottom-4" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="flex items-start gap-3 rounded-xl border border-accent/40 bg-panel p-3 text-sm shadow-xl">
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
          <p className="flex-1">{t.text}</p>
          <button className="text-muted hover:text-text" aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
