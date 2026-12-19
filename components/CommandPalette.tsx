"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFetch } from "@/lib/hooks";
import { actions } from "@/lib/store";
import type { SymbolMatch } from "@/lib/types";
import { normalizeSymbol } from "@/lib/validate";

type Item = { id: string; label: string; hint?: string; run: () => void };

const PAGES = [
  ["Overview", "/"],
  ["Companion", "/companion"],
  ["Wealth", "/wealth"],
  ["Goals", "/goals"],
  ["Markets", "/markets"],
  ["News", "/news"],
  ["Alerts", "/alerts"],
  ["Settings & data", "/settings"],
] as const;

/** Event other components dispatch to open the palette (e.g. the search button). */
export const OPEN_PALETTE = "fc:open-palette";

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE, onOpen);
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const search = useFetch<{ results: SymbolMatch[] }>(open && debounced.length >= 2 ? `/api/search?q=${encodeURIComponent(debounced)}` : null);

  const close = () => {
    setOpen(false);
    setQ("");
    setActive(0);
  };
  const go = (href: string) => () => {
    close();
    router.push(href);
  };

  const items = useMemo<Item[]>(() => {
    const needle = q.trim().toLowerCase();
    const list: Item[] = [];
    for (const [label, href] of PAGES) if (!needle || label.toLowerCase().includes(needle)) list.push({ id: `p${href}`, label, hint: "Page", run: go(href) });
    if (!needle || "hide show amounts privacy".includes(needle))
      list.push({ id: "privacy", label: "Hide / show amounts", hint: "Privacy", run: () => (actions.togglePrivacy(), close()) });
    if (!needle || "add asset holding".includes(needle)) list.push({ id: "add", label: "Add an asset", hint: "Wealth", run: go("/wealth") });
    if (!needle || "new goal".includes(needle)) list.push({ id: "goal", label: "Plan a goal", hint: "Goals", run: go("/goals") });
    if (!needle || "stress test crash scenario".includes(needle)) list.push({ id: "stress", label: "Stress-test my finances", hint: "Wealth", run: go("/wealth#stress") });
    if (!needle || "health score".includes(needle)) list.push({ id: "health", label: "My financial health score", hint: "Overview", run: go("/#health") });
    for (const r of search.data?.results.slice(0, 6) ?? [])
      list.push({ id: `s${r.symbol}${r.exchange}`, label: `${r.symbol} — ${r.name}`, hint: r.exchange || "Market", run: go(`/markets?symbol=${encodeURIComponent(r.symbol)}`) });
    const sym = normalizeSymbol(q);
    if (sym && !list.some((i) => i.id.startsWith(`s${sym}`))) list.push({ id: "sym", label: `Open ${sym} in Markets`, hint: "Market", run: go(`/markets?symbol=${encodeURIComponent(sym)}`) });
    if (needle.length >= 3) list.push({ id: "ask", label: `Ask the companion: “${q.trim()}”`, hint: "AI", run: go(`/companion?q=${encodeURIComponent(q.trim())}`) });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, search.data]);

  if (!open) return null;
  const sel = Math.min(active, Math.max(0, items.length - 1));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={close}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={input}
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            const n = Math.max(1, items.length);
            if (e.key === "Escape") close();
            else if (e.key === "Enter" && items[sel]) items[sel].run();
            else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setActive((sel + (e.key === "ArrowDown" ? 1 : -1) + n) % n);
            }
          }}
          placeholder="Search pages, markets, or ask a question…"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[sel] ? `cmd-${items[sel].id}` : undefined}
          className="rounded-none! border-0! border-b! border-line! bg-transparent! px-5! py-4! text-base"
        />
        <ul id="palette-list" role="listbox" className="max-h-80 overflow-auto py-2">
          {items.map((it, i) => (
            <li
              key={it.id}
              id={`cmd-${it.id}`}
              role="option"
              aria-selected={i === sel}
              onMouseEnter={() => setActive(i)}
              onClick={it.run}
              className={`mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm ${i === sel ? "bg-panel-2" : ""}`}
            >
              <span className="flex-1 truncate">{it.label}</span>
              {it.hint && <span className="text-xs text-muted">{it.hint}</span>}
            </li>
          ))}
          {search.loading && <li className="px-5 py-2 text-xs text-muted">Searching markets…</li>}
          {!items.length && !search.loading && <li className="px-5 py-3 text-sm text-muted">No results</li>}
        </ul>
        <p className="border-t border-line px-5 py-2 text-[11px] text-muted">↑↓ to move · Enter to open · Esc to close · ⌘K / Ctrl+K anywhere</p>
      </div>
    </div>
  );
}

export function PaletteButton({ compact = false }: { compact?: boolean }) {
  return (
    <button
      onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE))}
      aria-label="Search and commands"
      className={compact ? "rounded-lg p-2 text-muted hover:text-text" : "mb-4 flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-muted transition hover:text-text"}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      {!compact && (
        <>
          Search
          <kbd className="ml-auto rounded border border-line px-1.5 text-[10px]">⌘K</kbd>
        </>
      )}
    </button>
  );
}
