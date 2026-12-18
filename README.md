# Financial Companion

Your AI-powered personal financial intelligence companion: track wealth in any currency, explore global markets, follow personalised news, set smart alerts, and ask an AI that explains rather than advises.

Product strategy, pricing and launch plan: **[PRODUCT.md](PRODUCT.md)**.

## Features

| | |
| --- | --- |
| **Landing page** (`/welcome`) | Public marketing page with FAQ, SEO metadata, sitemap, robots and a generated share image |
| **Onboarding** | Three-step first run: base currency, interests, rough totals (or CSV / sample data) |
| **Overview** | Daily brief, net worth, allocation, unrealised gain, observations, watchlist, economy, news for you |
| **Companion** | Streaming AI chat with financial guardrails; optional portfolio context; "Explain this move" from any asset |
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

Open http://localhost:3000. **It runs with no keys at all:** market and economic data fall back to clearly-labelled demo data, and the AI explains how to connect it. Add keys to `.env.local` to go live (all have free tiers):

| Variable | Enables | Get it |
| --- | --- | --- |
| `GEMINI_API_KEY` | AI companion | https://aistudio.google.com/apikey |
| `TWELVE_DATA_API_KEY` | Live quotes, charts, search | https://twelvedata.com |
| `FRED_API_KEY` | Live US economic indicators | https://fred.stlouisfed.org/docs/api/api_key.html |
| `FINNHUB_API_KEY` | Reliable financial news (recommended) | https://finnhub.io |

Exchange rates (open.er-api.com) need no key. Without a Finnhub key, news falls back to GDELT, which needs none but is slow and rate-limited to one request every 5 seconds per IP. Shared hosting IPs often hit that limit, and the app then shows "News is temporarily unavailable" rather than invented stories.

## Quality checks

```bash
npm run check
```

Runs type-checking, lint, unit tests (net worth, FX, alerts, input validation, import sanitising) and a production build.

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
lib/providers/  Twelve Data, FRED, Finnhub/GDELT, exchange rates, Gemini
tests/          Vitest unit tests
```

## Deploying

- **Private beta:** Vercel Hobby works out of the box (import the repo, add env vars). Hobby is non-commercial.
- Set `NEXT_PUBLIC_SITE_URL` to your domain so share images and the sitemap use it. Point marketing links at `/welcome`.
- **Before charging customers:** move to a commercial plan, such as Vercel Pro, or Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare), and to paid tiers of the AI and market-data providers. See [PRODUCT.md](PRODUCT.md#stack-and-real-costs).

## Disclaimer

Educational information only — not investment, tax or legal advice. Have the terms and privacy text in `/legal` reviewed by a lawyer before launch.
