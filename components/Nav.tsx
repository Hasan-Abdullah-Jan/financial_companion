"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { chat, useChat } from "@/lib/companion/chat";
import { PaletteButton } from "./CommandPalette";
import { Logo, LogoMark } from "./Logo";
import { PrivacyToggle } from "./PrivacyToggle";

const I = {
  home: "M3 11.5l9-7.5 9 7.5M5.5 9.8V20h13V9.8",
  companion: "M4 5h16v11H8l-4 4V5zM8.5 9.5h7M8.5 12.5h4",
  wealth: "M3 7h18v12H3zM3 11h18M16 15h2",
  goals: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01",
  markets: "M3 17l5-5 4 4 8-8M15 8h5v5",
  news: "M4 5h13v14H6a2 2 0 01-2-2V5zM17 9h3v8a2 2 0 01-2 2M8 9h5M8 13h5",
  alerts: "M6 16V11a6 6 0 1112 0v5l2 2H4l2-2zM10 20h4",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1A1.6 1.6 0 007 19.4a1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.6 1.6 0 003 15a1.6 1.6 0 00-1.5-1H1.4a2 2 0 110-4h.1A1.6 1.6 0 003 9a1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1A1.6 1.6 0 007 4.6 1.6 1.6 0 008 3.1V3a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1h.1a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  spark: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3zM18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3",
};

const GROUPS = [
  { label: "You", links: [
    { href: "/", label: "Overview", icon: I.home },
    { href: "/wealth", label: "Wealth", icon: I.wealth },
    { href: "/goals", label: "Goals", icon: I.goals },
  ] },
  { label: "World", links: [
    { href: "/markets", label: "Markets", icon: I.markets },
    { href: "/news", label: "News", icon: I.news },
    { href: "/alerts", label: "Alerts", icon: I.alerts },
  ] },
] as const;

export function Icon({ d, className = "h-[18px] w-[18px]" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
}

function NavLink({ href, label, icon }: { href: string; label: string; icon: string }) {
  const active = useActive()(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-white/[0.06] text-text" : "text-muted hover:bg-white/[0.03] hover:text-text"}`}
    >
      {active && <span className="absolute top-2 bottom-2 -left-4 w-[3px] rounded-r-full bg-accent shadow-[0_0_12px_#3ddc97]" />}
      <span className={active ? "text-accent" : ""}>
        <Icon d={icon} />
      </span>
      {label}
    </Link>
  );
}

function AskButton() {
  const c = useChat();
  return (
    <button onClick={chat.open} className="btn-primary press mb-3 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-accent-ink">
      <Icon d={I.spark} />
      Ask companion
      {c.busy ? <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-accent-ink" /> : <kbd className="ml-auto rounded bg-accent-ink/15 px-1.5 text-[10px] font-medium">/</kbd>}
    </button>
  );
}

const MORE = [
  { href: "/markets", label: "Markets", icon: I.markets },
  { href: "/news", label: "News", icon: I.news },
  { href: "/alerts", label: "Alerts", icon: I.alerts },
  { href: "/companion", label: "Companion & tools", icon: I.companion },
  { href: "/settings", label: "Settings & data", icon: I.settings },
];

function MobileBar() {
  const active = useActive();
  const path = usePathname();
  const c = useChat();
  // The sheet belongs to the page it was opened on, so navigating closes it.
  const [moreAt, setMoreAt] = useState<string | null>(null);
  const more = moreAt === path;
  const setMore = (v: boolean | ((m: boolean) => boolean)) => setMoreAt((typeof v === "function" ? v(more) : v) ? path : null);
  const moreActive = MORE.some((m) => active(m.href));
  const tab = (href: string, label: string, icon: string) => (
    <Link href={href} aria-current={active(href) ? "page" : undefined} className={`flex flex-col items-center gap-1 py-2 text-[10.5px] ${active(href) ? "text-accent" : "text-muted"}`}>
      <Icon d={icon} className="h-[22px] w-[22px]" />
      {label}
    </Link>
  );
  return (
    <>
      {more && (
        <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-modal="true" aria-label="More">
          <button className="anim-fade absolute inset-0 bg-black/50" onClick={() => setMore(false)} aria-label="Close" />
          <div className="anim-rise surface absolute inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] rounded-2xl border border-line p-2">
            {MORE.map((m) => (
              <Link key={m.href} href={m.href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${active(m.href) ? "bg-white/[0.06] text-accent" : "text-text"}`}>
                <Icon d={m.icon} />
                {m.label}
              </Link>
            ))}
            <div className="mt-1 border-t border-line pt-1">
              <PrivacyToggle withLabel />
            </div>
          </div>
        </div>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-end border-t border-line bg-ink/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        {tab("/", "Home", I.home)}
        {tab("/wealth", "Wealth", I.wealth)}
        <div className="flex justify-center">
          <button onClick={chat.open} aria-label="Ask your companion" className="btn-primary press relative -mt-5 mb-1.5 grid h-14 w-14 place-items-center rounded-2xl text-accent-ink ring-4 ring-ink">
            <Icon d={I.spark} className="h-6 w-6" />
            {c.busy && <span className="absolute top-2 right-2 h-2 w-2 animate-pulse rounded-full bg-accent-ink" />}
          </button>
        </div>
        {tab("/goals", "Goals", I.goals)}
        <button onClick={() => setMore((m) => !m)} aria-expanded={more} className={`flex flex-col items-center gap-1 py-2 text-[10.5px] ${moreActive || more ? "text-accent" : "text-muted"}`}>
          <Icon d={I.more} className="h-[22px] w-[22px]" />
          More
        </button>
      </nav>
    </>
  );
}

export function Nav() {
  const active = useActive();
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-ink/40 px-4 py-5 backdrop-blur md:flex">
        <Link href="/" className="mb-6 px-2" aria-label="Overview">
          <Logo />
        </Link>
        <AskButton />
        <PaletteButton />
        <nav className="flex flex-col gap-5" aria-label="Main">
          {GROUPS.map((g) => (
            <div key={g.label}>
              <p className="mb-1.5 px-3 text-[10.5px] font-medium tracking-[0.12em] text-muted/70 uppercase">{g.label}</p>
              <div className="flex flex-col gap-0.5">
                {g.links.map((l) => (
                  <NavLink key={l.href} {...l} />
                ))}
              </div>
            </div>
          ))}
          <div className="flex flex-col gap-0.5">
            <NavLink href="/companion" label="Companion & tools" icon={I.companion} />
          </div>
        </nav>
        <div className="mt-auto flex flex-col gap-0.5">
          <PrivacyToggle withLabel />
          <Link href="/settings" className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${active("/settings") ? "text-text" : "text-muted hover:text-text"}`}>
            <Icon d={I.settings} />
            Settings & data
          </Link>
          <p className="mt-3 flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[11px] text-muted">
            <Icon d={I.lock} className="h-3.5 w-3.5 text-accent" />
            Your data stays on this device
          </p>
        </div>
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-ink/80 px-4 py-3 backdrop-blur-xl md:hidden">
        <Link href="/" aria-label="Overview" className="flex items-center gap-2">
          <LogoMark size={28} />
          <span className="text-[15px] font-semibold tracking-tight">Companion</span>
        </Link>
        <div className="flex items-center gap-1">
          <PaletteButton compact />
          <PrivacyToggle />
        </div>
      </header>
      <MobileBar />
    </>
  );
}
