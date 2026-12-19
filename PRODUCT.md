# Financial Companion — Product & Launch Plan

> **Understand your money, everywhere.**
> An AI-powered financial intelligence companion: see everything you own in one currency, understand what moves it, and learn as you go. Private by design. Education, not advice.

## Why it wins

| Most finance apps | Financial Companion |
| --- | --- |
| US-centric, one currency | **Any asset, any currency** — cash in PKR, a flat in AED, gold, US stocks and crypto, netted against debt in one base currency (160+ currencies). |
| Demand bank logins | **Private by design** — no bank linking; data stays on the device. The AI sees a portfolio summary only when the user ticks "share". |
| Generic chatbots | **Context-aware AI** — "Explain this move" on any asset hands the AI the live quote, so answers are about *this* price, *today*. |
| Opaque numbers | **Honest data** — every figure is labelled Live, Demo or "as of"; news is never fabricated. |

Ideal first customers: globally-minded individuals with assets in several currencies or asset types (expats, families abroad, gold and property holders, new investors in emerging markets) who are underserved by US-only tools.

## MVP — the five features (built)

1. **AI Companion** — an agent that does the work, not just talks: it pulls live prices, computes return, volatility and drawdown, reads news and official data, reviews the user's finances (opt-in), and proposes alerts, goals and watchlist adds the user confirms in one tap. Every answer shows its steps and sources. Quick tools give the same real-data analysis without AI. Guardrails block buy/sell calls and invented figures.
2. **Wealth Tracker** — manual or live-priced holdings across 8 categories, multi-currency net worth, allocation, daily history, plain-language observations.
3. **Market Explorer** — global symbol search, quotes, 1M–5Y charts, 52-week range, watchlist.
4. **Personalised News** — real headlines (last 3 days) for chosen topics and watchlist companies.
5. **Smart Alerts** — price above/below and daily-move alerts with browser notifications and a 6-hour cooldown.

Plus, built beyond the original five: **Goals & projections** (cautious/balanced/optimistic real-return scenarios, time-to-goal, required monthly saving), a factual **daily brief**, **gain/loss** per holding from cost basis, **privacy mode** that blurs amounts, an **installable app** (PWA), a **landing page** with SEO and share images, **first-run onboarding** built for the activation metric, **CSV import**, and a **⌘K command palette**.

Deliberately excluded: bank integrations, trade execution, personalised investment recommendations.

## Stack and real costs

| Need | Choice | Free-tier caveat to respect |
| --- | --- | --- |
| App | Next.js 16 | — |
| Hosting | Vercel Hobby (beta) → Cloudflare Workers Paid or Vercel Pro | Vercel Hobby is **non-commercial**: move before the first payment. |
| AI | Gemini via Google AI Studio | Free-tier prompts may be used by Google; switch to paid before real users. |
| Market data | Twelve Data; Coinbase public data for crypto and gold (PAXG) | Twelve Data free tier is personal use, 8 req/min; buy a plan before charging. Coinbase market data needs no key. |
| Economy | FRED public CSV | Free, no key; show the FRED® notice (done in-app). |
| News | Finnhub (GDELT as no-key fallback) | Finnhub free key for beta, paid before charging; GDELT is free but rate-limited per IP. |
| FX | open.er-api.com | Free daily rates; attribution required (done in-app). |
| Accounts & sync (phase 2) | Supabase | Free projects pause after a week idle. |
| Payments (phase 2) | Lemon Squeezy or Paddle | Merchant of record handles global VAT/sales tax. |
| Domain | Any registrar + Cloudflare DNS | ~$10–15/year — the only unavoidable cost. |

**Realistic budget:** $0 for a private beta; about $15–40/month once charging (hosting + market data + AI usage), covered by the first 5–10 subscribers.

## Pricing

| Free | Pro — $7/month or $60/year |
| --- | --- |
| Wealth tracker, markets, news, in-app alerts | Everything in Free |
| 10 AI questions/day | Generous AI (fair use ~300/month) |
| Data on one device | Cloud sync across devices |
| — | Email alerts while the app is closed; weekly AI money brief |

50 paying users ≈ $350 MRR, enough to fund every paid tier above.

## Roadmap

| Phase | Ship | Exit criterion |
| --- | --- | --- |
| **0 — Beta (now)** | The MVP in this repo; 20–50 invited users | 40% add 3+ assets; weekly users return |
| **1 — Monetise** | Supabase auth + encrypted sync, Lemon Squeezy checkout, server-side email alerts (cron), paid AI and market data, commercial hosting | First 10 paying users |
| **2 — Grow (10–50 paid)** | Weekly AI brief, more languages, referral credit | 50 paying, <5% monthly churn |
| **3 — Scale (100+)** | Dividend/income tracking, optional read-only brokerage import, backups, security review | Demand-led |

Upgrade infrastructure only when a metric demands it — not ahead of revenue.

## Go-to-market (first 50 customers)

1. **Own a niche:** "net worth for people with money in more than one country." Post honest build-in-public updates in expat, personal-finance and gold-investor communities.
2. **Teach, don't pitch:** short explainers (inflation vs. savings, currency risk, gold) created with the companion; each links to the free app.
3. **Convert in-product:** the paywall appears at real value moments — second device, alerts while away, AI limit reached.
4. **Talk to every early user:** a 15-minute call is worth more than any ad spend at this stage.

## Guardrails (non-negotiable)

- Position as **education and organisation**, never as personal investment advice; no "buy/sell/hold" output, no price targets.
- Every page shows the disclaimer; the AI states uncertainty and refers tax/legal questions to licensed professionals.
- No fabricated data: demo values are labelled, and missing prices are excluded, not estimated.
- Have a lawyer review the terms, privacy policy and marketing claims in each launch market before charging.

## Success metrics

Activation (3+ assets in the first session) · week-4 retention · AI questions per active user · free→paid conversion (target 3–5%) · cost per active user.
