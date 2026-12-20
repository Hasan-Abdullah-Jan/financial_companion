import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { ProductPreview } from "@/components/marketing/ProductPreview";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} — ${TAGLINE}` },
  description:
    "Your financial health score, a stress test for your whole life, and an AI companion that does the work — on top of everything you own, in any currency. Private by design: no bank logins.",
  alternates: { canonical: "/welcome" },
};

const FAQ = [
  ["Is this financial advice?", "No. It's an educational and organising tool. It explains, runs the numbers and shows your own picture; decisions stay yours. For tax, legal or major decisions, talk to a licensed professional."],
  ["Do I need to connect my bank?", "Never. Enter rough totals in under a minute, import a CSV, or add holdings one by one. Live prices keep stocks, crypto and gold up to date."],
  ["Where is my data stored?", "In your browser, on your device. Nothing about your wealth reaches our servers unless you switch on “Use my finances” for a question to the AI."],
  ["How is the health score calculated?", "Six pillars — safety net, savings rate, debt, diversification, liquidity and goals — each scored from widely used rules of thumb and shown with its detail. Anything without data is left out, never guessed."],
  ["Which countries and currencies?", "Anywhere. Pick any base currency; assets in other currencies are converted at daily reference rates."],
];

function Tile({ className = "", eyebrow, title, body, children }: { className?: string; eyebrow: string; title: string; body: string; children?: ReactNode }) {
  return (
    <article className={`surface lift relative overflow-hidden rounded-3xl border border-line p-6 md:p-7 ${className}`}>
      <p className="text-[11px] font-medium tracking-[0.14em] text-accent uppercase">{eyebrow}</p>
      <h3 className="mt-2 text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{body}</p>
      {children && <div className="mt-6">{children}</div>}
    </article>
  );
}

const cta = "btn-primary press inline-flex items-center gap-2 rounded-xl px-6 py-3 font-semibold text-accent-ink";

export default function Welcome() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Logo height={30} />
          <nav className="hidden gap-7 text-sm text-muted md:flex" aria-label="Sections">
            <a href="#features" className="hover:text-text">Features</a>
            <a href="#how" className="hover:text-text">How it works</a>
            <a href="#privacy" className="hover:text-text">Privacy</a>
            <a href="#faq" className="hover:text-text">FAQ</a>
          </nav>
          <Link href="/" className="press rounded-lg border border-line bg-white/[0.03] px-3.5 py-2 text-sm font-medium hover:bg-white/[0.06]">
            Open the app
          </Link>
        </div>
      </header>

      <main>
        <section className="relative px-5 pt-20 pb-28 text-center md:pt-28">
          <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />
          <div className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(61_220_151/0.18),rgb(91_141_239/0.08),transparent)] blur-3xl" />
          <a href="#features" className="anim-rise mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pr-3 pl-1 text-xs text-muted hover:text-text">
            <span className="rounded-full bg-accent/15 px-2 py-0.5 font-medium text-accent">New</span>
            Financial Health Score & life stress test →
          </a>
          <h1 className="anim-rise mx-auto max-w-4xl text-5xl leading-[1.02] font-semibold tracking-[-0.04em] md:text-7xl">
            Your money,
            <br />
            <span className="text-gradient">finally making sense.</span>
          </h1>
          <p className="anim-rise mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">
            Everything you own in one currency, a score that shows where you stand, and an AI companion that runs the numbers on live data — then tells you your next move.
          </p>
          <div className="anim-rise mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/" className={cta}>
              Start in 60 seconds <span aria-hidden>→</span>
            </Link>
            <Link href="/companion" className="press rounded-xl border border-line bg-white/[0.03] px-6 py-3 font-medium hover:bg-white/[0.06]">
              Ask finie a question
            </Link>
          </div>
          <ul className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-muted">
            {["Free during beta", "No sign-up", "No bank logins", "Your data stays on your device"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <span className="text-accent">✓</span>
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-20">
            <ProductPreview />
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
          <div className="mb-12 max-w-2xl">
            <p className="text-sm font-medium text-accent">Everything in one place</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-[-0.03em] md:text-5xl">Not another tracker. A companion.</h2>
            <p className="mt-4 text-lg text-muted">Trackers show you numbers. This tells you what they mean, what could go wrong, and what to do next.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-6">
            <Tile className="md:col-span-4" eyebrow="Financial health" title="One score. Six pillars. Your next moves." body="Safety net, savings rate, debt, diversification, liquidity and goals — each scored and explained, with moves ranked by impact and set up in one tap.">
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {[
                  ["Safety", 62, "#f5c451"],
                  ["Saving", 100, "#3ddc97"],
                  ["Debt", 88, "#3ddc97"],
                  ["Spread", 54, "#f5c451"],
                  ["Liquidity", 91, "#3ddc97"],
                  ["Goals", 75, "#7bd88f"],
                ].map(([l, v, c]) => (
                  <div key={l as string} className="rounded-xl border border-line bg-ink/40 p-3">
                    <p className="text-[10px] text-muted">{l}</p>
                    <p className="text-lg font-semibold tabular">{v}</p>
                    <div className="mt-1 h-1 rounded-full bg-line">
                      <div className="h-1 rounded-full" style={{ width: `${v}%`, background: c as string }} />
                    </div>
                  </div>
                ))}
              </div>
            </Tile>
            <Tile className="md:col-span-2" eyebrow="Stress test" title="See the storm before it hits." body="A 2008-style crash, a crypto winter, a currency shock — applied to what you actually own.">
              <div className="space-y-2 text-xs">
                {[
                  ["2008-style crisis", 41],
                  ["Crypto winter", 18],
                  ["Currency −20%", 9],
                ].map(([l, v]) => (
                  <div key={l as string}>
                    <div className="flex justify-between">
                      <span className="text-muted">{l}</span>
                      <span className="text-down tabular">−{v}%</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-line">
                      <div className="h-1.5 rounded-full bg-down/80" style={{ width: `${v}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Tile>
            <Tile className="md:col-span-3" eyebrow="AI companion" title="It does the work, and shows it." body="Live prices, risk and return, news, official economic data and your own finances — every answer with its steps and sources. It suggests alerts and goals; nothing changes until you confirm.">
              <div className="space-y-1.5 text-xs text-muted">
                {["Checking live prices: BTC/USD, XAU/USD", "Analysing BTC/USD over 1Y", "Reviewing your finances"].map((s) => (
                  <p key={s} className="flex items-center gap-2">
                    <span className="text-accent">✓</span>
                    {s}
                  </p>
                ))}
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {["Coinbase", "FRED", "Your data on this device"].map((s) => (
                    <span key={s} className="rounded-full border border-line px-2 py-0.5 text-[10px]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </Tile>
            <Tile className="md:col-span-3" eyebrow="Every asset, every currency" title="Your whole life, one number." body="Cash in PKR, a flat in AED, gold, US shares and crypto — netted against debt in the currency you think in, priced live.">
              <div className="flex flex-wrap gap-2">
                {["USD", "EUR", "GBP", "PKR", "AED", "INR", "SAR", "TRY", "BRL", "XAU", "BTC", "ETH"].map((c) => (
                  <span key={c} className="rounded-lg border border-line bg-ink/40 px-2.5 py-1 font-mono text-xs text-muted">
                    {c}
                  </span>
                ))}
              </div>
            </Tile>
            <Tile className="md:col-span-2" eyebrow="Goals" title="Know exactly when." body="Cautious, balanced and optimistic paths, and what to save to arrive on time." />
            <Tile className="md:col-span-2" eyebrow="Daily brief" title="30 seconds, every morning." body="What changed in your net worth, watchlist, alerts and goals. Facts only." />
            <Tile className="md:col-span-2" eyebrow="Markets & news" title="Only what matters to you." body="Live quotes and charts, plus real headlines filtered to your interests and holdings." />
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
          <h2 className="text-center text-4xl font-semibold tracking-[-0.03em]">Set up in a minute. Useful for years.</h2>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              ["Tell it roughly what you have", "Rough totals in any currency, a CSV, or holdings one by one. Add your monthly income and spending."],
              ["Get your score and your moves", "See where you stand across six pillars, what a bad year would do, and the moves that matter most."],
              ["Ask anything, any time", "Press / on any page. finie checks live data, explains, and sets up alerts and goals you approve."],
            ].map(([t, b], i) => (
              <li key={t} className="relative rounded-3xl border border-line p-7">
                <span className="text-gradient text-5xl font-semibold tabular">0{i + 1}</span>
                <h3 className="mt-4 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="privacy" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-12">
          <div className="surface glow grid gap-8 rounded-3xl border border-line p-8 md:grid-cols-2 md:p-12">
            <div>
              <p className="text-sm font-medium text-accent">Private by design</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl">Your money is nobody&apos;s business. Including ours.</h2>
            </div>
            <ul className="space-y-4 text-sm">
              {[
                ["No bank logins, ever", "Nothing to connect, nothing to leak."],
                ["Stored on your device", "Your holdings live in your browser. We keep no copy."],
                ["You choose what the AI sees", "Off by default; switch on “Use my finances” per conversation."],
                ["Hide amounts with one tap", "Blur every figure on screen in public."],
              ].map(([t, b]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent/15 text-[11px] text-accent">✓</span>
                  <span>
                    <strong className="font-medium">{t}.</strong> <span className="text-muted">{b}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-3xl scroll-mt-20 px-5 py-24" id="faq" aria-labelledby="faq-title">
          <h2 id="faq-title" className="mb-8 text-center text-4xl font-semibold tracking-[-0.03em]">Questions</h2>
          <div className="surface divide-y divide-line rounded-2xl border border-line">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium marker:hidden">
                  {q}
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-accent transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="relative px-5 pt-12 pb-28 text-center">
          <div className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-80 w-[700px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(61_220_151/0.16),transparent)] blur-3xl" />
          <h2 className="mx-auto max-w-2xl text-4xl font-semibold tracking-[-0.03em] md:text-5xl">
            Know where you stand. <span className="text-gradient">Today.</span>
          </h2>
          <Link href="/" className={`${cta} mt-8`}>
            Open your dashboard <span aria-hidden>→</span>
          </Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-xs text-muted">
          <Logo />
          <p>
            Educational information only — not investment, tax or legal advice. ·{" "}
            <Link href="/legal" className="underline hover:text-text">
              Terms, privacy & data sources
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
