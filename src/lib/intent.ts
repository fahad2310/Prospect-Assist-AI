// Intent detection — the defensible core.
// Reads a customer's own transaction narrations and surfaces in-market life-event signals.
// Deterministic matcher used at data-gen + runtime; an LLM can re-explain these live (see /api/pitch).

import type { IntentType, LoanProduct, Transaction, IntentSignal } from "./types";

interface IntentRule {
  type: IntentType;
  label: string;
  product: LoanProduct;
  // matches transaction narration/merchant/category
  match: (t: Transaction) => boolean;
  strength: (t: Transaction) => number; // 0..1
  evidence: (t: Transaction) => string;
}

const inr = (n: number) => "₹" + Math.round(Math.abs(n)).toLocaleString("en-IN");

export const INTENT_RULES: IntentRule[] = [
  {
    type: "home_purchase",
    label: "Home purchase in motion",
    product: "home",
    match: (t) => t.category === "builder_payment",
    strength: (t) => Math.min(1, Math.abs(t.amount) / 500000),
    evidence: (t) => `Token/advance of ${inr(t.amount)} to ${t.merchant ?? "a builder"} — early home-buying signal.`,
  },
  {
    type: "auto_purchase",
    label: "Vehicle purchase intent",
    product: "auto",
    match: (t) => t.category === "auto_dealer",
    strength: (t) => Math.min(1, Math.abs(t.amount) / 150000),
    evidence: (t) => `Down-payment of ${inr(t.amount)} to ${t.merchant ?? "an auto dealer"}.`,
  },
  {
    type: "balance_transfer",
    label: "Balance-transfer opportunity",
    product: "personal",
    match: (t) => t.category === "emi_competitor",
    strength: (t) => Math.min(1, Math.abs(t.amount) / 40000),
    evidence: (t) => `Recurring EMI of ${inr(t.amount)} to ${t.merchant ?? "a competitor lender"} — refinance/BT candidate.`,
  },
  {
    type: "education_expense",
    label: "Education funding need",
    product: "personal",
    match: (t) => t.category === "tuition",
    strength: (t) => Math.min(1, Math.abs(t.amount) / 200000),
    evidence: (t) => `Tuition/fee payment of ${inr(t.amount)} to ${t.merchant ?? "an institution"}.`,
  },
  {
    type: "income_growth",
    label: "Rising income / affordability",
    product: "home",
    match: (t) => t.category === "salary" && !!t.narration.includes("APPRAISAL"),
    strength: () => 0.7,
    evidence: (t) => `Salary credit stepped up (${inr(t.amount)}) — improved affordability.`,
  },
];

// Detect intent signals from a transaction list. De-duplicates by (type) keeping the strongest+latest.
export function detectIntent(transactions: Transaction[]): IntentSignal[] {
  const byType = new Map<IntentType, IntentSignal>();
  for (const t of transactions) {
    for (const rule of INTENT_RULES) {
      if (!rule.match(t)) continue;
      const sig: IntentSignal = {
        type: rule.type,
        label: rule.label,
        product: rule.product,
        strength: rule.strength(t),
        evidence: rule.evidence(t),
        detectedAt: t.date,
      };
      const prev = byType.get(rule.type);
      if (!prev || sig.strength > prev.strength || sig.detectedAt > prev.detectedAt) {
        byType.set(rule.type, sig);
      }
    }
  }
  return [...byType.values()].sort((a, b) => b.strength - a.strength);
}

// Aggregate intent strength for a given product from detected signals.
export function intentScoreForProduct(signals: IntentSignal[], product: LoanProduct): number {
  const relevant = signals.filter((s) => s.product === product);
  if (relevant.length === 0) return 0;
  // combine: strongest signal dominates, extra signals add diminishing boost
  const sorted = relevant.map((s) => s.strength).sort((a, b) => b - a);
  let combined = sorted[0];
  for (let i = 1; i < sorted.length; i++) combined += sorted[i] * 0.3;
  // a single strong signal tops out ~85, not 100 — leaves headroom for score spread
  return Math.min(92, Math.round(combined * 85));
}

export const INTENT_LABELS: Record<IntentType, string> = {
  home_purchase: "Home purchase",
  auto_purchase: "Vehicle purchase",
  balance_transfer: "Balance transfer",
  liquidity_need: "Liquidity need",
  income_growth: "Income growth",
  education_expense: "Education expense",
};
