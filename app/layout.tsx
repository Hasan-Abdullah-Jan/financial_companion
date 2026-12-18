import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { AlertWatcher } from "@/components/AlertWatcher";
import { Nav } from "@/components/Nav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Financial Companion — your personal financial intelligence", template: "%s · Financial Companion" },
  description:
    "Track your wealth in any currency, understand markets, follow the news that matters to you, and ask an AI companion anything about money.",
  appleWebApp: { capable: true, title: "Companion", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0a0d12" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col md:flex-row">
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
      </body>
    </html>
  );
}
