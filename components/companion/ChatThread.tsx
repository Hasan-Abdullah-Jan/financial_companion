"use client";

import { useEffect, useRef } from "react";
import { chat, useChat } from "@/lib/companion/chat";
import { LIMITS } from "@/lib/guardrails";
import { useFinances } from "@/lib/useFinances";
import { Markdown } from "../Markdown";
import { Badge, Button } from "../ui";
import { ActionCard } from "./ActionCard";

/** Messages with live steps, sources and confirmable actions. */
export function ChatThread({ compact = false }: { compact?: boolean }) {
  const c = useChat();
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [c.turns]);

  return (
    <div className={compact ? "space-y-5" : "space-y-6"} aria-live="polite">
      {c.turns.map((t, i) =>
        t.role === "user" ? (
          <div key={i} className="anim-rise ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-panel-2 px-4 py-3 whitespace-pre-wrap">
            {t.content}
          </div>
        ) : (
          <div key={i} className="anim-rise max-w-full space-y-3">
            {t.steps.length > 0 && (
              <details className="text-xs text-muted" open={!t.done}>
                <summary className="cursor-pointer select-none">
                  {t.done ? (
                    `Used ${t.steps.length} step${t.steps.length > 1 ? "s" : ""}`
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                      {t.steps.at(-1) ?? "Working…"}
                    </span>
                  )}
                </summary>
                <ol className="mt-1.5 space-y-0.5 border-l border-line pl-3">
                  {t.steps.map((s, j) => (
                    <li key={j}>{s}</li>
                  ))}
                </ol>
              </details>
            )}
            {t.content ? (
              <Markdown text={t.content} />
            ) : (
              !t.steps.length && <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-accent" aria-label="Thinking" />
            )}
            {t.actions.map((a, j) => (
              <ActionCard key={j} action={a} />
            ))}
            {t.sources.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {t.sources.map((s) => (
                  <span key={s} className={`rounded-full border px-2 py-0.5 text-[11px] ${s.startsWith("Demo") ? "border-warn/40 text-warn" : "border-line text-muted"}`}>
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>
        ),
      )}
      {c.error && (
        <p role="alert" className="text-sm text-down">
          {c.error}
        </p>
      )}
      <div ref={endRef} />
    </div>
  );
}

/** Question box with the "Use my finances" switch. */
export function Composer({ placeholder, context = "", autoFocus = false }: { placeholder?: string; context?: string; autoFocus?: boolean }) {
  const c = useChat();
  const { snapshot } = useFinances();
  return (
    <form
      className="rounded-2xl border border-line bg-panel p-3 shadow-lg shadow-black/20"
      onSubmit={(e) => {
        e.preventDefault();
        const box = e.currentTarget.elements.namedItem("q") as HTMLTextAreaElement;
        void chat.send(box.value, c.share ? snapshot : null, context);
        box.value = "";
      }}
    >
      <textarea
        name="q"
        autoFocus={autoFocus}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        rows={2}
        maxLength={LIMITS.chars}
        placeholder={placeholder ?? "Ask anything…"}
        aria-label="Your question"
        className="resize-none border-0! bg-transparent! p-1!"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-muted" title={snapshot ? "Sends your holdings, goals, cash flow and health score with your questions in this chat." : "Add holdings, goals or your monthly budget first"}>
          <input type="checkbox" className="w-auto!" checked={c.share && !!snapshot} onChange={(e) => chat.setShare(e.target.checked)} disabled={!snapshot} />
          Use my finances
        </label>
        {c.demo && <Badge tone="warn">AI not connected</Badge>}
        <Button type="submit" className="ml-auto" disabled={c.busy}>
          {c.busy ? "Working…" : "Ask"}
        </Button>
      </div>
    </form>
  );
}
