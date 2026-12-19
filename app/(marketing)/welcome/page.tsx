import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} — ${TAGLINE}` },
  description:
    "See everything you own in one currency — cash, property, gold, stocks, crypto and debt — understand what moves it, plan your goals, and ask an AI that explains rather than sells. Private by design.",
  alternates: { canonical: "/welcome" },
};

const FEATURES = [
  { title: "Every asset, every currency", body: "Cash in PKR, a flat in AED, gold, US shares and crypto — netted against debt in one base currency, priced live across 160+ currencies." },
  { title: "A companion that does the work", body: "It checks live prices, runs the numbers on risk and return, reads the news and your own finances, then shows its sources. It suggests alerts and goals; you confirm. It never tells you what to buy." },
  { title: "Goals you can see", body: "Know when you'll reach a home deposit or financial independence under cautious, balanced and optimistic scenarios — and what to save to get there." },
  { title: "Your financial health score", body: "One number from six pillars — safety net, savings rate, debt, diversification, liquidity, goals — with your next moves ranked by impact." },
  { title: "Stress-test your life", body: "See what a 2008-style crash, a crypto winter or a currency shock would do to everything you own, and how long your savings would last." },
  { title: "Markets, news & a daily brief", body: "Live quotes and charts, real headlines filtered to your interests, and a 30-second brief of what changed." },
  { title: "Private by design", body: "No bank logins. Your data stays on your device. Hide amounts with one tap. Export everything anytime." },
];

const FAQ = [
  ["Is this financial advice?", "No. It's an educational and organising tool. It explains concepts and shows your own numbers; decisions stay yours. For tax, legal or major decisions, talk to a licensed professional."],
  ["Do I need to connect my bank?", "Never. Enter rough totals in under a minute, import a CSV, or add holdings one by one. Live prices update stocks, crypto and gold automatically."],
  ["Where is my data stored?", "In your browser on this device. Nothing about your wealth reaches our servers unless you choose to share a summary with the AI for a question."],
  ["Which countries and currencies?", "Anywhere. Pick any base currency; assets in other currencies are converted with daily reference rates."],
];

export default function Welcome() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent font-bold text-accent-ink">F</span>
          {SITE_NAME}
        </span>
        <Link href="/" className="rounded-lg border border-line px-3.5 py-2 text-sm font-medium hover:bg-panel-2">
          Open the app
        </Link>
      </header>

      <main>
        <section className="mx-auto max-w-4xl px-5 pt-16 pb-20 text-center md:pt-24">
          <p className="mb-4 inline-block rounded-full border border-accent/40 px-3 py-1 text-xs text-accent">Free during beta · No sign-up · No bank logins</p>
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">{TAGLINE}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
            Your AI-powered financial companion: see everything you own in one currency, understand what moves it, and plan where it&apos;s going.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="rounded-xl bg-accent px-6 py-3 font-medium text-accent-ink hover:brightness-110">
              Start in 60 seconds
            </Link>
            <Link href="/companion" className="rounded-xl border border-line px-6 py-3 font-medium hover:bg-panel-2">
              Ask the AI a question
            </Link>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-5 pb-20 sm:grid-cols-2 lg:grid-cols-3" aria-label="Features">
          {FEATURES.map((f) => (
            <article key={f.title} className="rounded-2xl border border-line bg-panel p-6">
              <h2 className="font-semibold">{f.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
            </article>
          ))}
        </section>

        <section className="mx-auto max-w-3xl px-5 pb-20" aria-labelledby="faq">
          <h2 id="faq" className="mb-6 text-2xl font-semibold tracking-tight">Questions</h2>
          <div className="divide-y divide-line rounded-2xl border border-line bg-panel">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="mr-2 inline-block text-accent transition group-open:rotate-45">+</span>
                  {q}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 pb-24 text-center">
          <h2 className="text-3xl font-semibold tracking-tight">Know where you stand. Today.</h2>
          <Link href="/" className="mt-6 inline-block rounded-xl bg-accent px-6 py-3 font-medium text-accent-ink hover:brightness-110">
            Open your dashboard
          </Link>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl border-t border-line px-5 py-8 text-xs leading-relaxed text-muted">
        Educational information only — not investment, tax or legal advice. ·{" "}
        <Link href="/legal" className="underline hover:text-text">
          Terms, privacy & data sources
        </Link>
      </footer>
    </div>
  );
}
