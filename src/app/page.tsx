import Link from "next/link";
import { ArrowRight, Radar, Radio, Gauge, ScanLine, ShieldCheck, Sparkles } from "lucide-react";
import { getStats, getBenchmark } from "@/lib/data";
import { pct } from "@/lib/utils";

export default function Home() {
  const s = getStats();
  const b = getBenchmark();
  const lift = (b.topDecileConversion / b.baseConversion).toFixed(1);

  return (
    <div className="min-h-screen bg-paper">
      {/* top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest">
            <Radar size={17} className="text-white" />
          </span>
          <span className="display text-lg font-semibold text-ink">ProspectIQ</span>
        </div>
        <div className="flex items-center gap-5 text-sm">
          <Link href="/analytics" className="hidden text-ink-soft hover:text-ink sm:block">Performance</Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2 font-medium text-white hover:bg-forest-bright"
          >
            Open console <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      {/* hero */}
      <section className="mx-auto max-w-6xl px-6 pb-8 pt-10 md:pt-16">
        <div className="rise">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1">
            <span className="signal-dot h-1.5 w-1.5 rounded-full bg-ember" />
            <span className="eyebrow !text-ink-soft">IDBI Innovate 2026 · Track 02 · Prospect Assist AI</span>
          </div>
          <h1 className="display mt-5 max-w-4xl text-4xl leading-[1.05] text-ink md:text-6xl">
            The bank already knows who wants a loan.
            <br />
            <span className="text-forest">It&apos;s written in the transaction data.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft md:text-lg">
            ProspectIQ reads a bank&apos;s own first-party transactions to find in-market retail-lending prospects —
            ranking every customer by <b className="text-ink">Propensity × Intent × Capacity</b>, inferring true
            income, and firing an explainable next-best-action. Spray-and-pray becomes precision.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-forest px-5 py-3 font-medium text-white hover:bg-forest-bright"
            >
              Explore the live prospect queue <ArrowRight size={17} />
            </Link>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-5 py-3 font-medium text-ink hover:bg-paper"
            >
              See the benchmark
            </Link>
          </div>
        </div>

        {/* live stat strip */}
        <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
          {[
            { k: pct(b.topDecileConversion, 0), v: "top-decile conversion", accent: true },
            { k: `${lift}×`, v: `lift over ${pct(b.baseConversion, 0)} blanket base`, accent: false },
            { k: b.income.r2.toFixed(2), v: "income-inference R²", accent: false },
            { k: s.withIntent.toLocaleString("en-IN"), v: "customers in-market now", accent: false },
          ].map((x, i) => (
            <div key={i} className="bg-card px-5 py-6">
              <div className={`display text-3xl md:text-4xl ${x.accent ? "text-ember" : "text-ink"}`}>{x.k}</div>
              <div className="mt-1 text-xs text-muted">{x.v}</div>
            </div>
          ))}
        </div>
      </section>

      {/* problem */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="eyebrow">The problem</div>
        <h2 className="display mt-2 max-w-3xl text-2xl text-ink md:text-3xl">
          Retail lending runs on traditional metrics — and converts at 2–5%.
        </h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { t: "Spray-and-pray targeting", d: "Offers blasted to the whole base on coarse filters — CIBIL, declared income, employer tier. Most are ignored." },
            { t: "No signal of intent", d: "The bank can't tell who's about to need a loan, even though builder tokens, dealer down-payments and competitor EMIs sit in its own data." },
            { t: "Declared ≠ actual income", d: "Repayment capacity is guessed from a form, not the money actually moving through the account — so good customers are missed and risky ones over-lent." },
          ].map((x) => (
            <div key={x.t} className="rounded-[var(--radius)] border border-line bg-card p-5">
              <h3 className="font-semibold text-ink">{x.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* approach — 3 pillars */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="eyebrow">The approach</div>
          <h2 className="display mt-2 text-2xl text-ink md:text-3xl">Three AI signals, one Prospect Score.</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              { icon: Gauge, t: "Propensity", q: "Will they take the product?", d: "Gradient-boosted model over relationship depth, product holdings, balances and credit quality.", accent: false },
              { icon: Radio, t: "Intent", q: "Are they in-market now?", d: "NLP reads transaction narrations for life-events — home tokens, auto down-payments, competitor EMIs, tuition, salary hikes.", accent: true },
              { icon: ScanLine, t: "Capacity", q: "Can they repay?", d: "Income inferred from inflow patterns, FOIR-capped pre-approved amount — responsible lending built in.", accent: false },
            ].map((x) => (
              <div key={x.t} className="rounded-[var(--radius)] border border-line bg-paper p-6">
                <span className={`grid h-10 w-10 place-items-center rounded-lg ${x.accent ? "bg-ember/10 text-ember" : "bg-forest/10 text-forest"}`}>
                  <x.icon size={20} />
                </span>
                <h3 className="display mt-4 text-xl text-ink">{x.t}</h3>
                <p className="mt-0.5 text-sm font-medium text-muted">{x.q}</p>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{x.d}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-2xl text-sm text-ink-soft">
            Fused into a 0–100 score with <b className="text-ink">explainable reason codes</b> and an{" "}
            <b className="text-ink">LLM-generated pitch</b> — so a relationship manager knows exactly who to call, why,
            and what to say.
          </p>
        </div>
      </section>

      {/* features */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="eyebrow">What&apos;s inside</div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Radio, t: "Intent from the money trail", d: "The defensible core — reads a customer's own transactions for in-market life events, not a bureau score." },
            { icon: ScanLine, t: "True-income estimator", d: "Inferred income with a confidence band and a declared-vs-actual delta for prudent underwriting." },
            { icon: ShieldCheck, t: "FOIR guardrail", d: "Pre-approved amounts capped at real repayment capacity — over-leverage flagged, not offered." },
            { icon: Gauge, t: "Explainable reason codes", d: "SHAP-style contribution bars behind every score — audit-ready for the bank and the regulator." },
            { icon: Sparkles, t: "Next-best-action + AI pitch", d: "Product, amount, ROI, channel, best contact window, and a personalized outreach message." },
            { icon: Radar, t: "Lender-agnostic engine", d: "A pluggable data adapter — point it at any lender's first-party transaction data." },
          ].map((x) => (
            <div key={x.t} className="rounded-[var(--radius)] border border-line bg-card p-5">
              <x.icon size={18} className="text-forest" />
              <h3 className="mt-3 font-semibold text-ink">{x.t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="overflow-hidden rounded-2xl bg-ink p-10 text-center">
          <h2 className="display text-3xl text-white">See it work on {s.total.toLocaleString("en-IN")} customers.</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/70">
            The console ranks a full synthetic base, surfaces intent from every transaction trail, and turns each
            prospect into an action. No real customer data — 100% synthetic.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-ember px-6 py-3 font-medium text-white hover:bg-ember-soft"
          >
            Open the prospect queue <ArrowRight size={17} />
          </Link>
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          ProspectIQ · IDBI Innovate 2026 · Track 02 — Prospect Assist AI. Built with synthetic data; no proprietary or
          real customer information.
        </p>
      </section>
    </div>
  );
}
