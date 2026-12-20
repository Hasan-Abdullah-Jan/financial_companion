"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { ChatThread, Composer } from "../companion/ChatThread";
import { QuickTools } from "../companion/QuickTools";
import { LogoMark } from "../Logo";
import { Button, PageHeader } from "../ui";
import { chat, useChat } from "@/lib/companion/chat";
import { LIMITS } from "@/lib/guardrails";
import { useFinances } from "@/lib/useFinances";

const STARTERS: { q: string; finances?: boolean }[] = [
  { q: "Review my finances — what should I fix first?", finances: true },
  {
    q: "Am I on track for my goals? What would get me there faster?",
    finances: true,
  },
  {
    q: "How have Bitcoin and gold compared over the past year, risk included?",
  },
  { q: "What do today's interest rates and inflation mean for my savings?" },
];

export function Companion() {
  const router = useRouter();
  const params = useSearchParams();
  const initialQ = (params.get("q") ?? "").slice(0, LIMITS.chars);
  const c = useChat();
  const { snapshot } = useFinances();
  const started = useRef(false);
  const send = (q: string, withFinances = false) =>
    void chat.send(q, withFinances || c.share ? snapshot : null);

  useEffect(() => chat.close(), []);

  // Questions handed over from other screens (?q=) are sent once, then removed from the URL.
  useEffect(() => {
    if (!initialQ || started.current) return;
    started.current = true;
    router.replace("/companion", { scroll: false });
    send(initialQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQ]);

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col">
      <PageHeader
        title="Ask finie"
        subtitle="Answers from live prices, official data and your own numbers — with sources. It explains and suggests; you decide."
        action={
          c.turns.length > 0 && (
            <Button variant="ghost" onClick={chat.reset}>
              New chat
            </Button>
          )
        }
      />

      <QuickTools onAsk={(q, f) => send(q, f)} />

      <div className="mt-6 flex-1">
        {c.turns.length === 0 ? (
          <>
            <div className="anim-rise mb-6 flex flex-col items-center pt-4 text-center">
              <div className="relative">
                <div className="absolute inset-0 -z-10 scale-150 rounded-full bg-accent/20 blur-2xl" />
                <LogoMark size={52} />
              </div>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight">
                What do you want to figure out?
              </h2>
              <p className="mt-1 max-w-md text-sm text-muted">
                I check live prices, official data and — if you allow it — your
                own finances, then show my working.
              </p>
            </div>
            <div className="stagger grid gap-3 sm:grid-cols-2">
              {STARTERS.map((s) => (
                <button
                  key={s.q}
                  onClick={() => send(s.q, s.finances && !!snapshot)}
                  className="surface lift press rounded-xl border border-line p-4 text-left text-sm"
                >
                  {s.q}
                  {s.finances && (
                    <span className="mt-1 block text-[11px] text-muted">
                      {snapshot
                        ? "Uses your finances"
                        : "Add holdings for a personal answer"}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </>
        ) : (
          <ChatThread />
        )}
      </div>

      <div className="sticky bottom-20 mt-6 md:bottom-4">
        <Composer placeholder="Ask anything: “Compare Bitcoin and gold”, “Can I afford a $30k car in 2 years?”, “Alert me if ETH drops below 3,000”" />
      </div>
      <p className="mt-3 text-center text-[11px] text-muted">
        AI can make mistakes; check the sources. Educational information only —
        not financial advice.
      </p>
    </div>
  );
}
