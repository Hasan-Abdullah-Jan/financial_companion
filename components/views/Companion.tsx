"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Markdown } from "../Markdown";
import { Badge, Button, PageHeader } from "../ui";
import { money, pct, price } from "@/lib/format";
import { usePortfolio, useQuotes } from "@/lib/hooks";
import { LIMITS, type ChatMessage } from "@/lib/guardrails";
import { useAppState } from "@/lib/store";
import { CATEGORY_LABEL } from "@/lib/types";

const STARTERS = [
  "How should I think about building an emergency fund?",
  "Explain compound interest with a simple example",
  "What does a strong US dollar mean for global markets?",
  "How do I read a company's earnings report?",
];

/** Builds the opt-in summary shared with the AI. Shares shapes and totals, never account details. */
function useContext(): string {
  const s = useAppState();
  const { nw } = usePortfolio();
  const { map } = useQuotes(s.watchlist);
  const lines: string[] = [];
  if (s.assets.length) {
    lines.push(`Net worth: ${money(nw.total, nw.currency)} (assets ${money(nw.assets, nw.currency)}, debt ${money(nw.debt, nw.currency)}).`);
    lines.push(`Allocation: ${nw.byCategory.map((c) => `${CATEGORY_LABEL[c.category]} ${Math.round(c.share * 100)}%`).join(", ") || "n/a"}.`);
  }
  const quotes = s.watchlist.flatMap((w) => (map[w] ? [`${w} ${price(map[w].price)} ${map[w].currency} (${pct(map[w].changePct)} today, as of ${map[w].asOf}${map[w].demo ? ", DEMO DATA — not real" : ""})`] : []));
  if (quotes.length) lines.push(`Watchlist: ${quotes.join("; ")}.`);
  if (s.interests.length) lines.push(`Interests: ${s.interests.join(", ")}.`);
  return lines.join("\n");
}

export function Companion() {
  const router = useRouter();
  const params = useSearchParams();
  const initialQ = (params.get("q") ?? "").slice(0, LIMITS.chars);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [share, setShare] = useState(false);
  const [demo, setDemo] = useState(false);
  const context = useContext();
  const started = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function send(text: string, history: ChatMessage[]) {
    const q = text.trim();
    if (!q || busy) return;
    const next: ChatMessage[] = [...history, { role: "user" as const, content: q }].slice(-LIMITS.messages + 1);
    while (next[0]?.role === "assistant") next.shift(); // conversations must open with the user
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setError("");
    setBusy(true);
    abortRef.current = new AbortController();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, context: share ? context : "" }),
        signal: abortRef.current.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "Something went wrong. Please try again.");
      }
      setDemo(res.headers.get("X-Demo") === "1");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: acc }]);
      }
      if (!acc.trim()) throw new Error("No answer was returned. Please rephrase and try again.");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setMessages(next);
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
    void send(initialQ, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ]);

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col">
      <PageHeader
        title="Companion"
        subtitle="Ask anything about money, markets or your finances. It explains — you decide."
        action={
          messages.length > 0 && (
            <Button variant="ghost" onClick={() => (abortRef.current?.abort(), setMessages([]), setError(""))}>
              New chat
            </Button>
          )
        }
      />

      <div className="flex-1 space-y-5" aria-live="polite">
        {messages.length === 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {STARTERS.map((s) => (
              <button key={s} onClick={() => void send(s, [])} className="rounded-xl border border-line bg-panel p-4 text-left text-sm transition hover:border-accent/50">
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-panel-2 px-4 py-3 whitespace-pre-wrap">
              {m.content}
            </div>
          ) : (
            <div key={i} className="max-w-[92%]">
              {m.content ? <Markdown text={m.content} /> : <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-accent" aria-label="Thinking" />}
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
          void send(input, messages.filter((m) => m.content));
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
          placeholder="Ask about a concept, a market move, or your own portfolio…"
          aria-label="Your question"
          className="resize-none border-0! bg-transparent! p-1!"
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted" title={context || "Nothing to share yet"}>
            <input type="checkbox" className="w-auto!" checked={share} onChange={(e) => setShare(e.target.checked)} disabled={!context} />
            Share my portfolio summary for context
          </label>
          {demo && <Badge tone="warn">AI not connected</Badge>}
          <Button type="submit" className="ml-auto" disabled={busy || !input.trim()}>
            {busy ? "Thinking…" : "Ask"}
          </Button>
        </div>
      </form>
      <p className="mt-3 text-center text-[11px] text-muted">AI can make mistakes. Educational information only — not financial advice.</p>
    </div>
  );
}
