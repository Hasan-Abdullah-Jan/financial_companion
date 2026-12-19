"use client";

import { useSyncExternalStore } from "react";
import { LIMITS, type ChatMessage } from "../guardrails";
import type { CompanionAction, CompanionEvent } from "./schema";

/**
 * One conversation shared by the Companion page and the Ask panel, so it
 * survives navigation. Kept in memory only (never written to storage).
 */
export type Turn =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; steps: string[]; sources: string[]; actions: CompanionAction[]; done: boolean };

export interface ChatState {
  turns: Turn[];
  busy: boolean;
  error: string;
  demo: boolean;
  share: boolean; // "Use my finances"
  panelOpen: boolean;
}

let state: ChatState = { turns: [], busy: false, error: "", demo: false, share: false, panelOpen: false };
const subs = new Set<() => void>();
let abort: AbortController | null = null;
const set = (patch: Partial<ChatState>) => {
  state = { ...state, ...patch };
  subs.forEach((s) => s());
};
const SERVER: ChatState = state;

export function useChat(): ChatState {
  return useSyncExternalStore(
    (cb) => (subs.add(cb), () => void subs.delete(cb)),
    () => state,
    () => SERVER,
  );
}

export const chat = {
  get: (): ChatState => state,
  setShare: (share: boolean) => set({ share }),
  open: () => set({ panelOpen: true }),
  close: () => set({ panelOpen: false }),
  reset() {
    abort?.abort();
    set({ turns: [], error: "", busy: false });
  },
  /** Sends a question. `finances` is the opt-in snapshot, or null. */
  async send(text: string, finances: Record<string, unknown> | null, context = "") {
    const q = text.trim().slice(0, LIMITS.chars);
    if (!q || state.busy) return;
    const done = state.turns.filter((t) => t.content);
    const messages: ChatMessage[] = [...done.map((t) => ({ role: t.role, content: t.content })), { role: "user" as const, content: q }].slice(-LIMITS.messages + 1);
    while (messages[0]?.role === "assistant") messages.shift(); // conversations must open with the user
    const base: Turn[] = [...done, { role: "user", content: q }];
    let reply: Extract<Turn, { role: "assistant" }> = { role: "assistant", content: "", steps: [], sources: [], actions: [], done: false };
    const paint = () => set({ turns: [...base, { ...reply }] });
    set({ busy: true, error: "", ...(finances ? { share: true } : {}) });
    paint();
    abort = new AbortController();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, finances, context }),
        signal: abort.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "Something went wrong. Please try again.");
      }
      set({ demo: res.headers.get("X-Demo") === "1" });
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
        const { done: end, value } = await reader.read();
        if (end) break;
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
      set({ turns: reply.content ? [...base, { ...reply, done: true }] : base, error: (e as Error).message });
    } finally {
      set({ busy: false });
    }
  },
};
