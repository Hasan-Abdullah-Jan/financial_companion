import Link from "next/link";
import { AlertWatcher } from "@/components/AlertWatcher";
import { AskPanel } from "@/components/companion/AskPanel";
import { Toaster } from "@/components/Toaster";
import { CommandPalette } from "@/components/CommandPalette";
import { Nav } from "@/components/Nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <Nav />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-10">{children}</main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-24 text-xs leading-relaxed text-muted md:px-8 md:pb-8">
          Educational information only — not investment, tax or legal advice. Market data may be delayed.{" "}
          <Link href="/legal" className="underline hover:text-text">
            Terms, privacy & data sources
          </Link>
        </footer>
      </div>
      <AlertWatcher />
      <CommandPalette />
      <AskPanel />
      <Toaster />
    </div>
  );
}
