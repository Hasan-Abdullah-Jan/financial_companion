import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "finie — your money, finally making sense", template: "%s · finie" },
  description:
    "Track your wealth in any currency, understand markets, follow the news that matters to you, and ask an AI companion anything about money.",
  appleWebApp: { capable: true, title: "finie", statusBarStyle: "black-translucent" },
  openGraph: { type: "website", siteName: "finie" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#07090c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
