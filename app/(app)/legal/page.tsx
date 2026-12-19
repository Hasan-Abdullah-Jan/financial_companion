import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Terms, privacy & data sources" };

export default function Page() {
  return (
    <>
      <PageHeader title="Terms, privacy & data sources" subtitle="Plain language. Have a qualified lawyer review before charging customers." />
      <div className="space-y-5 text-sm leading-relaxed">
        <Card title="Not financial advice">
          <p>
            Financial Companion provides general educational information and tools to organise your own records. It is not a broker, investment adviser or
            tax adviser, and nothing in the app is a recommendation to buy, sell or hold any asset. AI answers can be wrong. Consider your circumstances and
            consult a licensed professional before making financial decisions.
          </p>
        </Card>
        <Card title="Privacy">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Assets, watchlist, alerts and history are stored only in your browser&apos;s local storage. We have no copy.</li>
            <li>Market symbols and news topics you look up are sent to our server to fetch data from the providers below.</li>
            <li>Questions to the AI companion are sent to Google&apos;s Gemini API. Your holdings, goals and alerts are included only when you switch on “Use my finances” in that chat. The AI can only propose changes (such as an alert); nothing is saved unless you confirm it.</li>
            <li>No bank logins, no account linking, no selling of data.</li>
          </ul>
        </Card>
        <Card title="Data sources">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Market data: Twelve Data (stocks, ETFs, FX, metals) and Coinbase Exchange public data (crypto; gold via PAX Gold, PAXG-USD). Prices may be delayed and are not guaranteed accurate.</li>
            <li>
              Economic data: Federal Reserve Bank of St. Louis (FRED). This product uses FRED® data but is not endorsed or certified by the Federal Reserve
              Bank of St. Louis.
            </li>
            <li>
              News: Finnhub and The GDELT Project. Headlines link to their original publishers.
            </li>
            <li>
              <a href="https://www.exchangerate-api.com" className="underline" rel="noopener noreferrer" target="_blank">
                Rates by Exchange Rate API
              </a>
              .
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}
