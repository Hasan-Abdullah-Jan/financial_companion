"use client";

import Link from "next/link";
import { useState } from "react";
import type { Health, Move } from "@/lib/health";
import { actions } from "@/lib/store";
import { toast } from "@/lib/toast";
import { ask } from "../companion/AskPanel";
import { ScoreRing, scoreColor } from "../motion";
import { Button, Skeleton } from "../ui";
import { ProfileEditor } from "./ProfileEditor";

const LEVEL_COPY: Record<NonNullable<Health["level"]>, string> = {
  Fragile: "A few moves will make a big difference. Start at the top.",
  Building: "The foundations are forming. Keep going.",
  Solid: "You're in good shape. Polish the weak spots.",
  Strong: "Excellent. Protect what you've built.",
};

function MoveRow({ m, i, onProfile }: { m: Move; i: number; onProfile: () => void }) {
  const [done, setDone] = useState(false);
  const cta = m.cta;
  return (
    <li className="flex flex-wrap gap-x-3 gap-y-2 py-3 sm:flex-nowrap">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-xs text-muted">{i + 1}</span>
      <div className="min-w-0 flex-1 basis-[calc(100%-2.25rem)] sm:basis-auto">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{m.title}</p>
          {m.points > 0 && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">up to +{m.points} pts</span>}
        </div>
        <p className="sensitive mt-0.5 text-sm text-muted">{m.why}</p>
      </div>
      <div className="ml-9 shrink-0 self-center sm:ml-0">
        {cta.kind === "profile" && <Button onClick={onProfile}>Add</Button>}
        {cta.kind === "link" && (
          <Link href={cta.href} className="inline-flex rounded-lg border border-line px-3 py-2 text-sm hover:bg-panel-2">
            {cta.label}
          </Link>
        )}
        {cta.kind === "ask" && (
          <Button variant="ghost" onClick={() => ask(cta.q, true)}>
            ✦ Plan it
          </Button>
        )}
        {cta.kind === "goal" &&
          (done ? (
            <span className="text-sm text-up">✓ Goal set</span>
          ) : (
            <Button
              onClick={() => {
                const id = crypto.randomUUID();
                actions.upsertGoal({ id, ...cta.goal, saved: 0, trackNetWorth: false, createdAt: new Date().toISOString() });
                setDone(true);
                toast(`Goal “${cta.goal.name}” created`, { action: { label: "Undo", run: () => (actions.removeGoal(id), setDone(false)) } });
              }}
            >
              Start goal
            </Button>
          ))}
      </div>
    </li>
  );
}

/** Score, the six pillars behind it, and the next moves ranked by impact. */
export function HealthCard({ health }: { health: Health | null }) {
  const [editing, setEditing] = useState(false);
  if (!health) return <Skeleton className="h-72 w-full" />;
  const moves = health.moves.slice(0, 4);

  return (
    <section className="surface glow rounded-2xl border border-line p-5 md:p-6" id="health" aria-labelledby="health-title">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <ScoreRing score={health.score} label={health.level ?? "Add data"} />
        <div className="min-w-0 flex-1">
          <h2 id="health-title" className="text-lg font-semibold tracking-tight">
            Financial health
          </h2>
          <p className="text-sm text-muted">{health.level ? LEVEL_COPY[health.level] : "Add a little data and your score appears. Nothing leaves this device."}</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-3">
            {health.pillars.map((p) => (
              <li key={p.id} title={p.detail}>
                <div className="flex justify-between text-xs">
                  <span className="text-muted">{p.label}</span>
                  <span className="tabular">{p.score === null ? "—" : p.score}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-line">
                  {p.score !== null && <div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${Math.max(3, p.score)}%`, background: scoreColor(p.score) }} />}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {editing && (
        <div className="anim-rise mt-5">
          <ProfileEditor onDone={() => setEditing(false)} />
        </div>
      )}

      {moves.length > 0 && (
        <div className="mt-6">
          <h3 className="text-xs font-medium tracking-wide text-muted uppercase">Your next moves</h3>
          <ol className="mt-1 divide-y divide-line">
            {moves.map((m, i) => (
              <MoveRow key={m.id} m={m} i={i} onProfile={() => setEditing(true)} />
            ))}
          </ol>
        </div>
      )}
      <p className="mt-3 text-[11px] text-muted">Rules of thumb from personal-finance education, applied to your own numbers. Not advice; hover a bar for the detail.</p>
    </section>
  );
}
