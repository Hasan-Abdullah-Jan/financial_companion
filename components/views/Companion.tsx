"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ActionCard } from "../companion/ActionCard";
import { QuickTools } from "../companion/QuickTools";
import { useFinances } from "../companion/useFinances";
import { Markdown } from "../Markdown";
import { Badge, Button, PageHeader } from "../ui";
import type { CompanionAction, CompanionEvent } from "@/lib/companion/schema";
import { LIMITS, type ChatMessage } from "@/lib/guardrails";

type Turn =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; steps: string[]; sources: string[]; actions: CompanionAction[]; done: boolean };

const STARTERS: { q: string; finances?: boolean }[] = [
  { q: "Review my finances — what should I fix first?", finances: true },
  { q: "Am I on track for my goals? What would get me there faster?", finances: true },
  { q: "How have Bitcoin and gold compared over the past year, risk included?" },
  { q: "What do today's interest rates and inflation mean for my savings?" },
];

const empty = (): Extract<Turn, { role: "assistant" }> => ({ role: "assistant", content: "", steps: [], sources: [], actions: [], done: false });

export function Companion() {
  const router = useRouter();
  const params = useSearchParams();
  const initialQ = (params.get("q") ?? "").slice(0, LIMITS.chars);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [share, setShare] = useState(false);
  const [demo, setDemo] = useState(false);
  const { snapshot } = useFinances();
  const started = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function send(text: string, withFinances = share) {
    const q = text.trim();
    if (!q || busy) return;
    if (withFinances && snapshot) setShare(true);
    const history: ChatMessage[] = turns.filter((t) => t.content).map((t) => ({ role: t.role, content: t.content }));
    const messages: ChatMessage[] = [...history, { role: "user" as const, content: q }].slice(-LIMITS.messages + 1);
    while (messages[0]?.role === "assistant") messages.shift(); // conversations must open with the user
    const base: Turn[] = [...turns.filter((t) => t.content), { role: "user", content: q }];
    let reply = empty();
    const paint = () => setTurns([...base, { ...reply }]);
    paint();
    setInput("");
    setError("");
    setBusy(true);
    abortRef.current = new AbortController();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, finances: withFinances ? snapshot : null }),
        signal: abortRef.current.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "Something went wrong. Please try again.");
      }
      setDemo(res.headers.get("X-Demo") === "1");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      const apply = (line: string) => {
        if (!line.trim()) return;
        let e: CompanionEvent;
        try {
          e = JSON.parse(line);
        } catch {
          return;
        }
        if (e.type === "status") reply = { ...reply, steps: [...reply.steps, e.text] };
        else if (e.type === "source") reply = { ...reply, sources: [...new Set([...reply.sources, e.label])] };
        else if (e.type === "action") reply = { ...reply, actions: [...reply.actions, e.action] };
        else if (e.type === "text") reply = { ...reply, content: reply.content + e.text };
        else if (e.type === "error") throw new Error(e.message);
        paint();
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        lines.forEach(apply);
      }
      apply(buf);
      if (!reply.content.trim()) throw new Error("No answer was returned. Please rephrase and try again.");
      reply = { ...reply, done: true };
      paint();
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setTurns(reply.content ? [...base, { ...reply, done: true }] : base);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Questions handed over from other screens (?q=) are sent once, then removed from the URL.
  useEffect(() => {
    if (!initialQ || started.current) return;
    started.current = true;
    router.replace("/companion", { scroll: false });
    void send(initialQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ]);

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col">
      <PageHeader
        title="Companion"
        subtitle="Answers from live prices, official data and your own numbers — with sources. It explains and suggests; you decide."
        action={
          turns.length > 0 && (
            <Button variant="ghost" onClick={() => (abortRef.current?.abort(), setTurns([]), setError(""), setBusy(false))}>
              New chat
            </Button>
          )
        }
      />

      <QuickTools onAsk={(q, f) => void send(q, f || share)} />

      <div className="mt-6 flex-1 space-y-6" aria-live="polite">
        {turns.length === 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {STARTERS.map((s) => (
              <button
                key={s.q}
                onClick={() => void send(s.q, s.finances && !!snapshot)}
                className="rounded-xl border border-line bg-panel p-4 text-left text-sm transition hover:border-accent/50"
              >
                {s.q}
                {s.finances && <span className="mt-1 block text-[11px] text-muted">{snapshot ? "Uses your finances" : "Add holdings for a personal answer"}</span>}
              </button>
            ))}
          </div>
        )}
        {turns.map((t, i) =>
          t.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-panel-2 px-4 py-3 whitespace-pre-wrap">
              {t.content}
            </div>
          ) : (
            <div key={i} className="max-w-[92%] space-y-3">
              {t.steps.length > 0 && (
                <details className="text-xs text-muted" open={!t.done}>
                  <summary className="cursor-pointer select-none">
                    {t.done ? `Used ${t.steps.length} step${t.steps.length > 1 ? "s" : ""}` : (t.steps.at(-1) ?? "Working…")}
                  </summary>
                  <ol className="mt-1.5 space-y-0.5 border-l border-line pl-3">
                    {t.steps.map((s, j) => (
                      <li key={j}>{s}</li>
                    ))}
                  </ol>
                </details>
              )}
              {t.content ? <Markdown text={t.content} /> : <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-accent" aria-label="Thinking" />}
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
        {error && (
          <p role="alert" className="text-sm text-down">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="sticky bottom-20 mt-6 rounded-2xl border border-line bg-panel p-3 md:bottom-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={2}
          maxLength={LIMITS.chars}
          placeholder="Ask anything: “Compare Bitcoin and gold”, “Can I afford a $30k car in 2 years?”, “Alert me if ETH drops below 3,000”"
          aria-label="Your question"
          className="resize-none border-0! bg-transparent! p-1!"
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted" title={snapshot ? "Sends your holdings, goals and alerts with your questions in this chat. Off by default." : "Add holdings or goals first"}>
            <input type="checkbox" className="w-auto!" checked={share && !!snapshot} onChange={(e) => setShare(e.target.checked)} disabled={!snapshot} />
            Use my finances
          </label>
          {demo && <Badge tone="warn">AI not connected</Badge>}
          <Button type="submit" className="ml-auto" disabled={busy || !input.trim()}>
            {busy ? "Working…" : "Ask"}
          </Button>
        </div>
      </form>
      <p className="mt-3 text-center text-[11px] text-muted">AI can make mistakes; check the sources. Educational information only — not financial advice.</p>
    </div>
  );
}
