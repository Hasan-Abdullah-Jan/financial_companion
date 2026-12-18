"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PaletteButton } from "./CommandPalette";
import { PrivacyToggle } from "./PrivacyToggle";

const LINKS = [
  { href: "/", label: "Overview", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
  { href: "/companion", label: "Companion", icon: "M4 5h16v11H8l-4 4V5z" },
  { href: "/wealth", label: "Wealth", icon: "M3 7h18v12H3zM3 11h18M16 15h2" },
  { href: "/goals", label: "Goals", icon: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01" },
  { href: "/markets", label: "Markets", icon: "M3 17l5-5 4 4 8-8M15 8h5v5" },
  { href: "/news", label: "News", icon: "M4 5h13v14H6a2 2 0 01-2-2V5zM17 9h3v8a2 2 0 01-2 2M8 9h5M8 13h5" },
  { href: "/alerts", label: "Alerts", icon: "M6 16V11a6 6 0 1112 0v5l2 2H4l2-2zM10 20h4" },
] as const;

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function Nav() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line px-4 py-6 md:flex">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent font-bold text-accent-ink">F</span>
          <span className="font-semibold tracking-tight">Financial Companion</span>
        </Link>
        <PaletteButton />
        <nav className="flex flex-col gap-1" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active(l.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active(l.href) ? "bg-panel-2 text-text" : "text-muted hover:text-text"}`}
            >
              <Icon d={l.icon} />
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          <PrivacyToggle withLabel />
          <Link href="/settings" className={`rounded-lg px-3 py-2 text-sm ${active("/settings") ? "text-text" : "text-muted hover:text-text"}`}>
            Settings & data
          </Link>
        </div>
      </aside>
      <header className="flex items-center justify-between border-b border-line px-4 py-3 md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-ink">F</span>
          <span className="font-semibold tracking-tight">Financial Companion</span>
        </Link>
        <div className="flex items-center gap-1">
          <PaletteButton compact />
          <PrivacyToggle />
          <Link href="/settings" className="text-sm text-muted hover:text-text">
            Settings
          </Link>
        </div>
      </header>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-7 border-t border-line bg-ink/95 backdrop-blur md:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active(l.href) ? "page" : undefined}
            className={`flex flex-col items-center gap-1 py-2.5 text-[9.5px] ${active(l.href) ? "text-accent" : "text-muted"}`}
          >
            <Icon d={l.icon} />
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
