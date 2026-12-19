"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { chat, useChat } from "@/lib/companion/chat";
import { useFinances } from "@/lib/useFinances";
import { Button } from "../ui";
import { ChatThread, Composer } from "./ChatThread";

export const OPEN_ASK = "fc:ask";

/** Opens the Ask panel from anywhere, optionally sending a question. */
export function ask(q?: string, withFinances = false) {
  window.dispatchEvent(new CustomEvent(OPEN_ASK, { detail: { q, withFinances } }));
}

// `true` marks questions about the user's own money: those share finances (when any exist).
const PAGE_HINTS: Record<string, [string, boolean][]> = {
  "/": [["What's the single best thing I can do with my money this month?", true], ["What moved markets today, and does it affect me?", true]],
  "/wealth": [["Is my portfolio too concentrated?", true], ["How exposed am I to currency moves?", true]],
  "/goals": [["Am I on track for my goals?", true], ["How can I reach my goals sooner?", true]],
  "/markets": [["Compare Bitcoin and gold over the past year", false], ["What moved markets today?", false]],
  "/news": [["Summarise today's market news for me", false], ["What does this week's news mean for my money?", true]],
  "/alerts": [["Which price alerts would be useful for my holdings?", true]],
};

/** Companion available on every page: floating button, slide-over panel, “/” shortcut. */
export function AskPanel() {
  const c = useChat();
  const path = usePathname();
  const { snapshot } = useFinances();
  const onCompanion = path.startsWith("/companion");

  useEffect(() => {
    const onAsk = (e: Event) => {
      const { q, withFinances } = (e as CustomEvent<{ q?: string; withFinances?: boolean }>).detail ?? {};
      chat.open();
      if (q) void chat.send(q, withFinances || chat.get().share ? snapshot : null, `Page: ${path}`);
    };
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "/" && !onCompanion) {
        e.preventDefault();
        chat.open();
      }
      if (e.key === "Escape") chat.close();
    };
    window.addEventListener(OPEN_ASK, onAsk);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_ASK, onAsk);
      window.removeEventListener("keydown", onKey);
    };
  }, [snapshot, path, onCompanion]);

  if (onCompanion) return null;
  const hints = PAGE_HINTS[path] ?? PAGE_HINTS["/"];

  return (
    <>
      {!c.panelOpen && (
        <button
          onClick={chat.open}
          className="anim-rise fixed right-4 bottom-20 z-30 flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-semibold text-accent-ink shadow-xl shadow-accent/20 transition hover:brightness-110 md:right-6 md:bottom-6"
          aria-label="Ask your companion"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M4 5h16v11H8l-4 4V5z" />
          </svg>
          Ask
          <kbd className="hidden rounded bg-accent-ink/15 px-1.5 text-[10px] md:inline">/</kbd>
          {c.busy && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-ink" />}
        </button>
      )}
      {c.panelOpen && (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Ask your companion">
          <button className="anim-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={chat.close} aria-label="Close" />
          <aside className="anim-slide absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-ink">
            <header className="flex items-center gap-2 border-b border-line px-4 py-3">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-ink">F</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Companion</p>
                <p className="text-[11px] text-muted">Live data · sources shown · you confirm every change</p>
              </div>
              {c.turns.length > 0 && (
                <Button variant="ghost" className="px-2! py-1! text-xs" onClick={chat.reset}>
                  New
                </Button>
              )}
              <Link href="/companion" onClick={chat.close} className="rounded-md px-2 py-1 text-xs text-muted hover:text-text" title="Open full screen">
                ⤢
              </Link>
              <button onClick={chat.close} className="rounded-md px-2 py-1 text-muted hover:text-text" aria-label="Close panel">
                ✕
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-4 py-5">
              {c.turns.length === 0 ? (
                <div className="space-y-2">
                  <p className="mb-3 text-sm text-muted">Try:</p>
                  {hints.map(([h, personal]) => (
                    <button key={h} onClick={() => void chat.send(h, personal || c.share ? snapshot : null, `Page: ${path}`)} className="block w-full rounded-xl border border-line bg-panel p-3 text-left text-sm transition hover:border-accent/50">
                      {h}
                      {personal && snapshot && <span className="mt-0.5 block text-[11px] text-muted">Uses your finances</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <ChatThread compact />
              )}
            </div>
            <div className="border-t border-line p-3">
              <Composer context={`Page: ${path}`} autoFocus placeholder="Ask about this page, your money or the markets…" />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
