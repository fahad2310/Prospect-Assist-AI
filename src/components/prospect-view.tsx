"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, TrendingUp, TrendingDown, ShieldCheck, Radio, Layers, CheckCircle2 } from "lucide-react";
import type { Customer, LoanProduct, Transaction } from "@/lib/types";
import { PRODUCTS } from "@/lib/types";
import { cn, inr, fmtDate, scoreBand } from "@/lib/utils";
import { Card, Badge, Pillar, PRODUCT_LABEL } from "@/components/ui";
import { PitchPanel } from "@/components/pitch-panel";

const SIGNAL_CATEGORIES: Record<string, string> = {
  builder_payment: "Home-purchase signal",
  auto_dealer: "Vehicle-purchase signal",
  emi_competitor: "Balance-transfer signal",
  tuition: "Education-funding signal",
};

function txnSignal(t: Transaction): string | null {
  if (t.category === "salary" && t.narration.includes("APPRAISAL")) return "Income-growth signal";
  return SIGNAL_CATEGORIES[t.category] ?? null;
}

export function ProspectView({ customer }: { customer: Customer }) {
  const [product, setProduct] = useState<LoanProduct>(customer.topProduct);
  const s = customer.scores[product];
  const band = scoreBand(s.prospectScore);
  const txns = [...customer.transactions].reverse();
  const incomeDelta = s.inferredIncome - customer.declaredIncome;

  return (
    <div className="rise">
      <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={15} /> Back to queue
      </Link>

      {/* header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="display text-3xl text-ink">{customer.name}</h1>
          <div className="tnum mt-1 text-sm text-muted">
            {customer.id} · {customer.segment} · {customer.occupation} · {customer.city} · {customer.age} yrs
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge>CIBIL {customer.cibil}</Badge>
            <Badge>{Math.round(customer.relationshipTenureMonths / 12)}y relationship</Badge>
            {customer.productsHeld.map((p) => (
              <Badge key={p} tone="outline">{p}</Badge>
            ))}
          </div>
        </div>
        <div className="text-right">
          <div className="eyebrow">Prospect score</div>
          <div className="display text-5xl text-forest">{s.prospectScore}</div>
          <Badge tone={band.tone === "hot" ? "forest" : band.tone === "cold" ? "neutral" : "ember"}>{band.label} lead</Badge>
        </div>
      </div>

      {/* product tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {PRODUCTS.map((p) => {
          const active = p.id === product;
          const sc = customer.scores[p.id].prospectScore;
          return (
            <button
              key={p.id}
              onClick={() => setProduct(p.id)}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-colors",
                active ? "border-forest bg-forest text-white" : "border-line bg-card text-ink-soft hover:bg-paper",
              )}
            >
              {p.label}
              <span className={cn("tnum rounded px-1.5 py-0.5 text-[11px] font-semibold", active ? "bg-white/20" : "bg-paper text-muted")}>
                {sc}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
        {/* LEFT — the money trail ledger */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <div className="flex items-center gap-2">
                <Radio size={15} className="text-ember" />
                <h2 className="font-semibold text-ink">Money trail</h2>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                First-party transactions. Intent signals surface in <span className="text-ember">ember</span>.
              </p>
            </div>
            <Badge tone="ember">{s.intentSignals.length} signal{s.intentSignals.length === 1 ? "" : "s"}</Badge>
          </div>
          <div className="ledger-scroll max-h-[560px] overflow-y-auto">
            {txns.map((t, i) => {
              const signal = txnSignal(t);
              return (
                <div
                  key={i}
                  className={cn(
                    "flex items-center gap-3 border-b border-line/50 px-5 py-2.5 text-sm last:border-0",
                    signal && "border-l-2 border-l-ember bg-ember/[0.035]",
                  )}
                >
                  <span className="tnum w-20 shrink-0 text-[11px] text-muted">{fmtDate(t.date)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="tnum truncate text-[13px] text-ink">{t.narration}</div>
                    {signal && (
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-ember">
                        <span className="signal-dot h-1.5 w-1.5 rounded-full bg-ember" />
                        {signal}
                      </div>
                    )}
                  </div>
                  <span className={cn("tnum shrink-0 text-[13px] font-medium", t.amount > 0 ? "text-forest-bright" : "text-ink-soft")}>
                    {t.amount > 0 ? "+" : "−"}
                    {inr(Math.abs(t.amount))}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* RIGHT — decision panel */}
        <div className="flex flex-col gap-5">
          {/* pillars */}
          <Card className="p-5">
            <div className="eyebrow mb-3">Why this score — Propensity × Intent × Capacity</div>
            <div className="space-y-3">
              <Pillar label="Propensity to take product" value={s.propensity} />
              <Pillar label="In-market intent" value={s.intent} accent />
              <Pillar label="Repayment capacity" value={s.capacity} />
            </div>
            <div className="mt-4 border-t border-line pt-3">
              <div className="eyebrow mb-2">Reason codes</div>
              <div className="space-y-1.5">
                {s.reasonCodes.map((r, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-ink-soft">
                      {r.direction === "up" ? (
                        <TrendingUp size={13} className="text-forest-bright" />
                      ) : (
                        <TrendingDown size={13} className="text-ember" />
                      )}
                      {r.factor}
                    </span>
                    <span className={cn("tnum font-semibold", r.direction === "up" ? "text-forest-bright" : "text-ember")}>
                      {r.contribution > 0 ? "+" : ""}
                      {r.contribution}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* income + eligibility */}
          <Card className="p-5">
            <div className="eyebrow mb-3">Real-income assessment</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-muted">Declared income</div>
                <div className="tnum text-lg font-semibold text-ink-soft">{inr(customer.declaredIncome)}</div>
              </div>
              <div>
                <div className="text-xs text-muted">Inferred income · {Math.round(s.incomeConfidence * 100)}% conf.</div>
                <div className="tnum text-lg font-semibold text-forest">{inr(s.inferredIncome)}</div>
              </div>
            </div>
            {Math.abs(incomeDelta) > 3000 && (
              <p className="mt-2 text-xs text-ink-soft">
                Transaction inflows suggest actual income is{" "}
                <span className={incomeDelta > 0 ? "font-semibold text-forest-bright" : "font-semibold text-ember"}>
                  {inr(Math.abs(incomeDelta), { compact: true })}/mo {incomeDelta > 0 ? "higher" : "lower"}
                </span>{" "}
                than declared — {incomeDelta > 0 ? "capacity under-counted." : "underwrite with caution."}
              </p>
            )}

            {/* FOIR guardrail */}
            <div className="mt-4 border-t border-line pt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                  <ShieldCheck size={13} className="text-forest" /> FOIR after proposed EMI
                </span>
                <span className={cn("tnum text-sm font-semibold", s.foir <= 0.5 ? "text-forest" : "text-ember")}>
                  {Math.round(s.foir * 100)}%
                </span>
              </div>
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-line">
                <div
                  className={cn("h-full rounded-full", s.foir <= 0.5 ? "bg-forest" : "bg-ember")}
                  style={{ width: `${Math.min(100, s.foir * 100)}%` }}
                />
                <div className="absolute top-0 h-full w-px bg-ink/40" style={{ left: "50%" }} />
              </div>
              <p className="mt-1 text-[11px] text-muted">Guardrail: pre-approved amount capped so FOIR stays ≤ 50%.</p>
            </div>
          </Card>

          {/* NBA + pitch */}
          <Card className="overflow-hidden">
            <div className="border-b border-line bg-forest px-5 py-3.5 text-white">
              <div className="eyebrow !text-white/60">Next best action</div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="display text-xl">{PRODUCT_LABEL[product]}</span>
                {s.preApprovedAmount > 0 && (
                  <span className="tnum text-sm text-white/85">
                    pre-approved {inr(s.preApprovedAmount, { compact: true })} @ {s.recommendedRoi}% ·{" "}
                    {Math.round(s.recommendedTenureMonths / 12)}y · EMI {inr(s.expectedEmi, { compact: true })}
                  </span>
                )}
              </div>
              <div className="mt-2 flex gap-4 text-xs text-white/80">
                <span>Channel: <b className="text-white">{s.recommendedChannel}</b></span>
                <span>Best window: <b className="text-white">{s.bestContactWindow}</b></span>
              </div>
            </div>
            <PitchPanel customerId={customer.id} product={product} />
          </Card>
        </div>
      </div>

      {/* alternate-data corroboration — ecosystem readiness */}
      <Card className="mt-5 p-5">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-forest" />
          <h2 className="font-semibold text-ink">Alternate-data corroboration</h2>
        </div>
        <p className="mt-0.5 mb-4 text-xs text-muted">
          Every signal is cross-checked across IDBI&apos;s data ecosystem — not a single bureau score. Ready to plug into
          Account Aggregator, UPI, GST &amp; EPFO feeds.
        </p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { name: "Account Aggregator", note: "6-month bank-statement trail", ok: true },
            { name: "UPI", note: "Spend & inflow behaviour", ok: true },
            customer.segment === "Self-Employed"
              ? { name: "GST Network", note: "Business turnover cross-check", ok: true }
              : { name: "EPFO", note: "Salary & employment verified", ok: true },
            { name: "Credit Bureau", note: `CIBIL ${customer.cibil} on file`, ok: true },
          ].map((sdata) => (
            <div key={sdata.name} className="rounded-lg border border-line bg-paper p-3">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-forest-bright" />
                <span className="text-sm font-semibold text-ink">{sdata.name}</span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted">{sdata.note}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
