"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoMark } from "./Logo";
import { Button } from "./ui";
import { COMMON_CURRENCIES } from "@/lib/format";
import { actions, useAppState } from "@/lib/store";
import type { Asset, AssetCategory } from "@/lib/types";

const TOPICS = [
  "stock market",
  "inflation",
  "interest rates",
  "gold",
  "bitcoin",
  "real estate",
  "oil prices",
  "earnings",
  "emerging markets",
  "currencies",
];

const QUICK: {
  key: string;
  label: string;
  category: AssetCategory;
  hint: string;
  live?: string;
}[] = [
  {
    key: "cash",
    label: "Cash & savings",
    category: "cash",
    hint: "Bank accounts, cash, deposits",
  },
  {
    key: "stocks",
    label: "Investments",
    category: "stocks",
    hint: "Funds, shares, brokerage total",
  },
  {
    key: "property",
    label: "Property",
    category: "property",
    hint: "Estimated market value",
  },
  {
    key: "gold",
    label: "Gold (troy ounces)",
    category: "gold",
    hint: "Priced live from XAU/USD",
    live: "XAU/USD",
  },
  {
    key: "retirement",
    label: "Retirement",
    category: "retirement",
    hint: "Pension, provident fund, 401(k)",
  },
  {
    key: "debt",
    label: "Debt",
    category: "debt",
    hint: "Mortgage, loans, cards",
  },
];

/** First-run flow: three short steps to a personalised dashboard in under a minute. */
export function Onboarding() {
  const s = useAppState();
  const [step, setStep] = useState(0);
  const [currency, setCurrency] = useState(s.baseCurrency);
  const [topics, setTopics] = useState<string[]>(s.interests);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const finish = () => {
    const at = new Date().toISOString();
    const assets: Asset[] = [];
    for (const q of QUICK) {
      const n = Number(values[q.key]);
      if (!values[q.key] || !Number.isFinite(n) || n <= 0) continue;
      const base = {
        id: crypto.randomUUID(),
        name: q.label.replace(/ \(.*\)$/, ""),
        category: q.category,
        currency,
        updatedAt: at,
      };
      assets.push(
        q.live
          ? { ...base, currency: "USD", symbol: q.live, quantity: n }
          : { ...base, value: n },
      );
    }
    const num = (k: string) =>
      values[k] && Number.isFinite(Number(values[k])) && Number(values[k]) >= 0
        ? Number(values[k])
        : null;
    actions.setProfile({ income: num("income"), spending: num("spending") });
    actions.setBaseCurrency(currency);
    actions.setInterests(topics.slice(0, 8));
    assets.forEach(actions.upsertAsset);
    actions.completeOnboarding();
  };

  const steps = ["You", "What you own", "Ready"];
  return (
    <div className="anim-rise mx-auto max-w-2xl py-4 md:py-8">
      <div className="mb-8 flex items-center gap-3">
        <div className="relative">
          <div className="absolute inset-0 -z-10 scale-150 rounded-full bg-accent/25 blur-xl" />
          <LogoMark size={40} />
        </div>
        <p className="text-sm text-muted">
          Welcome — this takes about a minute.
        </p>
      </div>
      <div className="surface glow rounded-3xl border border-line p-6 md:p-10">
        <ol
          className="mb-8 flex items-center gap-3 text-xs"
          aria-label="Setup progress"
        >
          {steps.map((t, i) => (
            <li
              key={t}
              className={`flex items-center gap-2 ${i <= step ? "text-text" : "text-muted"}`}
              aria-current={i === step ? "step" : undefined}
            >
              <span
                className={`grid h-6 w-6 place-items-center rounded-full border ${i <= step ? "border-accent bg-accent text-accent-ink" : "border-line"}`}
              >
                {i + 1}
              </span>
              {t}
              {i < steps.length - 1 && <span className="h-px w-8 bg-line" />}
            </li>
          ))}
        </ol>

        {step === 0 && (
          <section>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
              See all your money in{" "}
              <span className="text-gradient">one place.</span>
            </h1>
            <p className="mt-2 text-muted">
              Private by design: everything you enter stays on this device. No
              bank logins.
            </p>
            <label className="mt-8 block max-w-xs text-sm">
              <span className="mb-1.5 block text-muted">
                Show my net worth in
              </span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {[...new Set([currency, ...COMMON_CURRENCIES])].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <p className="mt-6 mb-2 text-sm text-muted">
              What do you want to follow? (up to 8)
            </p>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => {
                const on = topics.includes(t);
                return (
                  <button
                    key={t}
                    aria-pressed={on}
                    onClick={() =>
                      setTopics(
                        on
                          ? topics.filter((x) => x !== t)
                          : topics.length < 8
                            ? [...topics, t]
                            : topics,
                      )
                    }
                    className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-accent bg-accent/10 text-text" : "border-line text-muted hover:text-text"}`}
                  >
                    {on ? "✓ " : "+ "}
                    {t}
                  </button>
                );
              })}
            </div>
            <div className="mt-8 flex gap-2">
              <Button onClick={() => setStep(1)}>Continue</Button>
              <Button variant="ghost" onClick={actions.completeOnboarding}>
                Skip setup
              </Button>
            </div>
          </section>
        )}

        {step === 1 && (
          <section>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
              Rough totals are fine.
            </h1>
            <p className="mt-2 text-muted">
              Add what applies in {currency}; you can refine, split or import
              holdings later.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {QUICK.map((q) => (
                <label key={q.key} className="block text-sm">
                  <span className="mb-1 block">{q.label}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder={q.live ? "0" : `0 ${currency}`}
                    value={values[q.key] ?? ""}
                    onChange={(e) =>
                      setValues({ ...values, [q.key]: e.target.value })
                    }
                  />
                  <span className="mt-1 block text-xs text-muted">
                    {q.hint}
                  </span>
                </label>
              ))}
            </div>
            <h2 className="mt-8 text-sm font-medium">
              Your month (optional, unlocks your health score)
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {[
                { key: "income", label: "Take-home income per month" },
                { key: "spending", label: "Spending per month" },
              ].map((f) => (
                <label key={f.key} className="block text-sm">
                  <span className="mb-1 block">{f.label}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder={`0 ${currency}`}
                    value={values[f.key] ?? ""}
                    onChange={(e) =>
                      setValues({ ...values, [f.key]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            {error && (
              <p role="alert" className="mt-4 text-sm text-down">
                {error}
              </p>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <Button
                onClick={() => {
                  if (
                    Object.values(values).some(
                      (v) =>
                        v !== "" &&
                        (!Number.isFinite(Number(v)) || Number(v) < 0),
                    )
                  )
                    return setError("Amounts must be zero or more.");
                  setError("");
                  setStep(2);
                }}
              >
                Continue
              </Button>
              <Button variant="ghost" onClick={() => setStep(0)}>
                Back
              </Button>
              <Link
                href="/wealth"
                onClick={() => (
                  actions.setBaseCurrency(currency),
                  actions.completeOnboarding()
                )}
                className="ml-auto text-sm text-muted hover:text-text"
              >
                Import a CSV instead →
              </Link>
            </div>
          </section>
        )}

        {step === 2 && (
          <section>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
              You&apos;re <span className="text-gradient">set.</span>
            </h1>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Your financial health score shows where you stand, and your next moves, ranked by impact.",
                "Your daily brief summarises what changed — facts, never tips.",
                "Press / on any page to ask the companion. It checks live data and shows its sources; you decide.",
                "Set goals to see when you'll get there, and alerts for prices that matter.",
                "Tap the eye icon any time to hide amounts on screen.",
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex gap-2">
              <Button onClick={finish}>Open my dashboard</Button>
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
