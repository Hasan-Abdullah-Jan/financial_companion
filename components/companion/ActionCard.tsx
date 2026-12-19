"use client";

import { useState } from "react";
import type { CompanionAction } from "@/lib/companion/schema";
import { money, price } from "@/lib/format";
import { monthLabel } from "@/lib/planning";
import { actions, useAppState } from "@/lib/store";
import { toast } from "@/lib/toast";
import { Button } from "../ui";

function describe(a: CompanionAction, base: string): string {
  switch (a.type) {
    case "create_alert":
      return a.condition === "move" ? `Alert me when ${a.symbol} moves ±${a.threshold}% in a day` : `Alert me when ${a.symbol} goes ${a.condition} ${price(a.threshold)}`;
    case "add_to_watchlist":
      return `Add ${a.symbol} to my watchlist`;
    case "create_goal":
      return `New goal “${a.name}”: ${money(a.target, base)} by ${monthLabel(a.deadline)}${a.monthly ? `, saving ${money(a.monthly, base)}/month` : ""}`;
  }
}

/** A change the companion proposed. Nothing happens until the user confirms. */
export function ActionCard({ action }: { action: CompanionAction }) {
  const s = useAppState();
  const [state, setState] = useState<"open" | "done" | "dismissed">(() =>
    action.type === "add_to_watchlist" && s.watchlist.includes(action.symbol) ? "done" : "open",
  );

  function confirm() {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    let undo = () => {};
    if (action.type === "create_alert") {
      actions.addAlert({ id, symbol: action.symbol, kind: action.condition, threshold: action.threshold, active: true, createdAt: now });
      undo = () => actions.removeAlert(id);
    }
    if (action.type === "add_to_watchlist" && !s.watchlist.includes(action.symbol)) {
      actions.toggleWatch(action.symbol);
      undo = () => actions.toggleWatch(action.symbol);
    }
    if (action.type === "create_goal") {
      actions.upsertGoal({ id, name: action.name, target: action.target, saved: 0, trackNetWorth: false, monthly: action.monthly, deadline: action.deadline, createdAt: now });
      undo = () => actions.removeGoal(id);
    }
    setState("done");
    const what = { create_alert: "Alert created", add_to_watchlist: "Added to watchlist", create_goal: "Goal created" }[action.type];
    toast(what, { action: { label: "Undo", run: () => (undo(), setState("open")) } });
  }

  if (state === "dismissed") return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/40 bg-accent/5 p-3 text-sm">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{describe(action, s.baseCurrency)}</p>
        {action.reason && <p className="mt-0.5 text-xs text-muted">{action.reason}</p>}
      </div>
      {state === "done" ? (
        <span className="text-xs font-medium text-up">✓ Done</span>
      ) : (
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setState("dismissed")}>
            Dismiss
          </Button>
          <Button onClick={confirm}>Confirm</Button>
        </div>
      )}
    </div>
  );
}
