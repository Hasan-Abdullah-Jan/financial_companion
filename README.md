# finie

<img src="assets/brand/finie-logo-source.png" alt="finie" width="420">


Your AI-powered personal financial intelligence companion: track wealth in any currency, explore global markets, follow personalised news, set smart alerts, and ask an AI that explains rather than advises.

Product strategy, pricing and launch plan: **[PRODUCT.md](PRODUCT.md)**.

## Features

| | |
| --- | --- |
| **Landing page** (`/welcome`) | Public marketing page with FAQ, SEO metadata, sitemap, robots and a generated share image |
| **Onboarding** | Three-step first run: base currency, interests, rough totals (or CSV / sample data) |
| **Overview** | Greeting, animated net worth, **Financial Health Score** (safety net, savings rate, debt, diversification, liquidity, goals) with next moves ranked by impact and one-tap actions, daily brief, watchlist, economy, news |
| **Stress test** | 2008-style crash, 2022 rate shock, crypto winter, property slump, currency shock, or your own sliders, applied to your holdings; income-loss runway |
| **Ask anywhere** | Companion slide-over on every page (press `/`), one conversation that follows you across pages |
| **Companion** | Tool-using AI agent: checks live prices, computes risk and return, reads news and official data, reviews your finances (opt-in), and proposes alerts, goals and watchlist adds you confirm with one tap. Shows its steps and sources. **Quick tools** (portfolio X-ray, analyse, compare, what-if, convert, economy) work on real data with no AI key |
| **Wealth** | Cash, stocks, crypto, gold, property, retirement, other and debt — manual or live-priced, in any currency; CSV import with preview |
| **Markets** | Global search, quotes, 1M–5Y charts, 52-week range, watchlist |
| **News** | Real headlines for your topics and watchlist companies |
| **Goals** | Goal tracking with progress, projected dates under 3 return scenarios, required monthly saving; growth explorer |
| **Alerts** | Above/below price and daily-move alerts with browser notifications |
| **Settings** | Export, import or erase all data |
| **Everywhere** | ⌘K / Ctrl+K command palette, privacy mode (blur amounts), installable app (PWA), mobile layout |

## Quick start

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Open http://localhost:3000. **It runs with no keys at all, on real data where a free public source exists:** crypto and gold prices (Coinbase public market data), US economic indicators (FRED), exchange rates (open.er-api.com) and news (GDELT). Stocks and ETFs fall back to clearly-labelled demo data until you add a Twelve Data key, and the conversational AI needs a Gemini key. Add keys to `.env.local` (all have free tiers):

| Variable | Enables | Get it |
| --- | --- | --- |
| `GEMINI_API_KEY` | AI companion | https://aistudio.google.com/apikey |
| `TWELVE_DATA_API_KEY` | Live stocks, ETFs, FX and metals; global search | https://twelvedata.com |
| `FRED_API_KEY` | Reliable US economic data (recommended in production; keyless CSV otherwise) | https://fred.stlouisfed.org/docs/api/api_key.html |
| `FINNHUB_API_KEY` | Reliable financial news (recommended) | https://finnhub.io |

Exchange rates (open.er-api.com) need no key. Without a Finnhub key, news falls back to GDELT, which needs none but is slow and rate-limited to one request every 5 seconds per IP. Shared hosting IPs often hit that limit, and the app then shows "News is temporarily unavailable" rather than invented stories.

## Quality checks

```bash
npm run check
```

Runs type-checking, lint, unit tests (net worth, FX, alerts, analytics, agent loop, input validation, import sanitising) and a production build.

## Architecture

- **Next.js 16 App Router** with Cache Components. Provider calls are cached server-side with `use cache` + `cacheLife` (quotes 5 min, charts hourly, search daily, news minutes, economy and FX hourly) to stay inside free-tier quotas; failures are cached for under a minute only.
- **Local-first:** personal data lives in the browser (`lib/store.ts`), never on the server. Import is validated and sanitised.
- **API keys stay server-side** in `/app/api/*` route handlers; symbol and chat inputs are validated; the AI route is rate-limited per IP (`AI_REQUESTS_PER_HOUR`, in-memory per instance).
- **No fabricated data:** demo values are flagged `demo: true` and badged in the UI; holdings without a live price or FX rate are excluded and marked "Unpriced"; news failures show an empty state.
- Security headers are set in `next.config.ts`.

```
app/            (app) pages with navigation, (marketing) landing page, /api route handlers
components/     UI (views/ holds one component per page)
lib/            domain logic (wealth, alerts, guardrails, validation), store, hooks
lib/companion/  agent loop, tool schema, server-side tool runner
lib/providers/  Twelve Data, Coinbase, FRED, Finnhub/GDELT, exchange rates, Gemini
tests/          Vitest unit tests
```

## Deploying

- **Private beta:** Vercel Hobby works out of the box (import the repo, add env vars). Hobby is non-commercial.
- Set `NEXT_PUBLIC_SITE_URL` to your domain so share images and the sitemap use it. Point marketing links at `/welcome`.
- **Before charging customers:** move to a commercial plan, such as Vercel Pro, or Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare), and to paid tiers of the AI and market-data providers. See [PRODUCT.md](PRODUCT.md#stack-and-real-costs).

## Disclaimer

Educational information only — not investment, tax or legal advice. Have the terms and privacy text in `/legal` reviewed by a lawyer before launch.
