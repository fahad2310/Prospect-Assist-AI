// Scoring engine — Propensity × Intent × Capacity → Prospect Score, with explainable reason codes.
// Transparent, deterministic, and reproducible. Same code runs at data-gen and (for recompute) in the app.

import type { Customer, LoanProduct, ProductScore, ReasonCode, Transaction, IntentSignal } from "./types";
import { PRODUCTS } from "./types";
import { detectIntent, intentScoreForProduct } from "./intent";

const MAX_FOIR = 0.5; // responsible-lending guardrail

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

// ---- EMI math ----
export function emiFor(principal: number, annualRatePct: number, tenureMonths: number): number {
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / tenureMonths;
  const f = Math.pow(1 + r, tenureMonths);
  return (principal * r * f) / (f - 1);
}
function principalFromEmi(emi: number, annualRatePct: number, tenureMonths: number): number {
  const r = annualRatePct / 12 / 100;
  if (r === 0) return emi * tenureMonths;
  const f = Math.pow(1 + r, tenureMonths);
  return (emi * (f - 1)) / (r * f);
}

// ---- Capacity: infer true income from transactions ----
export function inferIncome(transactions: Transaction[]): { inferredIncome: number; confidence: number } {
  const salaryCredits = transactions.filter((t) => t.category === "salary" && t.amount > 0).map((t) => t.amount);
  const otherInflow = transactions.filter((t) => t.category === "other_income" && t.amount > 0).map((t) => t.amount);
  if (salaryCredits.length === 0) {
    // self-employed: estimate from average monthly credits
    const credits = transactions.filter((t) => t.amount > 0).map((t) => t.amount);
    if (credits.length === 0) return { inferredIncome: 0, confidence: 0.2 };
    const monthlyish = credits.reduce((a, b) => a + b, 0) / Math.max(1, monthsSpan(transactions));
    return { inferredIncome: Math.round(monthlyish * 0.6), confidence: 0.45 };
  }
  const sorted = [...salaryCredits].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const avgOther = otherInflow.length ? otherInflow.reduce((a, b) => a + b, 0) / monthsSpan(transactions) : 0;
  const inferred = Math.round(median + avgOther);
  // confidence rises with regularity (more salary credits) and low variance
  const mean = salaryCredits.reduce((a, b) => a + b, 0) / salaryCredits.length;
  const variance = salaryCredits.reduce((a, b) => a + (b - mean) ** 2, 0) / salaryCredits.length;
  const cov = Math.sqrt(variance) / (mean || 1);
  const confidence = clamp(0.6 + Math.min(0.3, salaryCredits.length * 0.04) - cov, 0.4, 0.98);
  return { inferredIncome: inferred, confidence: Number(confidence.toFixed(2)) };
}

function monthsSpan(transactions: Transaction[]): number {
  if (transactions.length === 0) return 1;
  const dates = transactions.map((t) => new Date(t.date).getTime());
  const months = (Math.max(...dates) - Math.min(...dates)) / (1000 * 60 * 60 * 24 * 30);
  return Math.max(1, Math.round(months));
}

function existingEmiTotal(c: Customer): number {
  return c.transactions
    .filter((t) => t.category === "emi_competitor")
    .reduce((max, t) => Math.max(max, Math.abs(t.amount)), 0);
}

// ---- Propensity ----
function propensityScore(c: Customer, product: LoanProduct): { score: number; reasons: ReasonCode[] } {
  const reasons: ReasonCode[] = [];
  let s = 30;
  const push = (factor: string, pts: number) => {
    if (Math.abs(pts) < 1) return;
    s += pts;
    reasons.push({ factor, contribution: Math.round(pts), direction: pts >= 0 ? "up" : "down" });
  };

  // relationship depth
  const tenureBoost = Math.min(18, (c.relationshipTenureMonths / 120) * 18);
  push(`Relationship tenure ${Math.round(c.relationshipTenureMonths / 12)}y`, tenureBoost);
  push(`${c.productsHeld.length} products held`, Math.min(12, c.productsHeld.length * 3));

  // balance strength
  const balBoost = Math.min(15, (c.avgMonthlyBalance / 500000) * 15);
  push("Healthy avg balance", balBoost);

  // credit quality
  push(`CIBIL ${c.cibil}`, ((c.cibil - 700) / 150) * 12);

  // product-age fit
  const fit: Record<LoanProduct, [number, number]> = {
    home: [28, 45],
    auto: [24, 50],
    personal: [23, 55],
    mortgage: [30, 55],
  };
  const [lo, hi] = fit[product];
  const inBand = c.age >= lo && c.age <= hi;
  push(`Age fit for ${product}`, inBand ? 8 : -6);

  // segment nudge
  if (product === "home" && c.segment === "Salaried") push("Salaried → home-loan fit", 6);
  if (product === "personal" && c.segment === "Self-Employed") push("Self-employed → liquidity fit", 5);
  if (product === "mortgage" && c.segment === "Self-Employed" && c.avgMonthlyBalance > 300000)
    push("Self-employed + high balance → LAP fit", 14);
  if (product === "mortgage" && c.segment === "Professional") push("Professional → LAP fit", 7);

  return { score: Math.round(clamp(s)), reasons };
}

// ---- Full product score ----
export function scoreProduct(c: Customer, product: LoanProduct, signals: IntentSignal[]): ProductScore {
  const meta = PRODUCTS.find((p) => p.id === product)!;
  const { inferredIncome, confidence } = inferIncome(c.transactions);
  const existingEmi = existingEmiTotal(c);

  const { score: propensity, reasons: pReasons } = propensityScore(c, product);
  const intent = intentScoreForProduct(signals, product);

  // credit-tiered target FOIR: better credit is offered a higher debt-to-income ceiling.
  // 0.35 at CIBIL 650 → up to the 0.50 cap at CIBIL 830.
  const targetFoir = Math.min(MAX_FOIR, 0.35 + ((c.cibil - 650) / 180) * 0.15);
  const existingFoir = inferredIncome > 0 ? existingEmi / inferredIncome : 1;

  const tenure = Math.min(meta.maxTenureMonths, product === "home" ? 240 : product === "mortgage" ? 144 : 48);
  const roi = Number((meta.baseRoi + (c.cibil < 720 ? 1.2 : c.cibil > 780 ? -0.4 : 0)).toFixed(1));

  // room to lend up to the target FOIR after existing obligations
  const disposable = Math.max(0, inferredIncome * targetFoir - existingEmi);
  const preApprovedAmount = Math.max(0, Math.round(principalFromEmi(disposable, roi, tenure) / 10000) * 10000);
  const expectedEmi = preApprovedAmount > 0 ? Math.round(emiFor(preApprovedAmount, roi, tenure)) : 0;
  // FOIR at the offered amount — over-extended customers (already past cap) are declined (amount 0)
  const foir = inferredIncome > 0
    ? Number(((existingEmi + expectedEmi) / inferredIncome).toFixed(2))
    : 1;

  // capacity reflects headroom relative to the cap
  const capacityRatio = inferredIncome > 0 ? Math.max(0, MAX_FOIR - existingFoir) / MAX_FOIR : 0;
  const capacity = Math.round(clamp(capacityRatio * 100));

  // fuse — weighted blend, no saturating multiplier
  let prospect = 0.35 * propensity + 0.4 * intent + 0.25 * capacity;
  if (capacity < 20) prospect *= 0.7; // can't repay → suppress
  const prospectScore = Math.round(clamp(prospect));

  // reason codes: propensity factors + intent + capacity, top signed
  const reasonCodes: ReasonCode[] = [...pReasons];
  if (intent > 0)
    reasonCodes.push({ factor: `Intent signal (${signals.find((s) => s.product === product)?.label ?? "in-market"})`, contribution: Math.round(intent * 0.4), direction: "up" });
  reasonCodes.push({ factor: capacity >= 50 ? "Strong repayment capacity" : "Limited repayment headroom", contribution: Math.round((capacity - 50) * 0.25), direction: capacity >= 50 ? "up" : "down" });
  reasonCodes.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

  const channel: ProductScore["recommendedChannel"] =
    prospectScore >= 75 ? "RM Call" : prospectScore >= 55 ? "App Push" : prospectScore >= 40 ? "Tele-calling" : "Email";
  const bestContactWindow = c.segment === "Salaried" ? "Weekday 6–8 PM" : "Weekday 11 AM–1 PM";

  return {
    product,
    propensity,
    intent,
    capacity,
    prospectScore,
    intentSignals: signals.filter((s) => s.product === product),
    reasonCodes: reasonCodes.slice(0, 6),
    inferredIncome,
    incomeConfidence: confidence,
    foir,
    preApprovedAmount,
    recommendedRoi: roi,
    recommendedTenureMonths: tenure,
    recommendedChannel: channel,
    bestContactWindow,
    expectedEmi,
    convertLabel: 0, // set by generator
  };
}

// Expected conversion probability for a prospect at a given score (0–100).
// Single source of truth shared by the data generator's labels and the campaign simulator,
// so projected conversions stay consistent with the benchmark.
export function expectedConversion(scoreOutOf100: number): number {
  const x = scoreOutOf100 / 100;
  return Math.max(0, Math.min(0.85, 0.004 + 5.5 * Math.max(0, x - 0.56) ** 2));
}

// Score every product for a customer.
export function scoreCustomer(c: Customer): Record<LoanProduct, ProductScore> {
  const signals = detectIntent(c.transactions);
  const out = {} as Record<LoanProduct, ProductScore>;
  for (const p of PRODUCTS) out[p.id] = scoreProduct(c, p.id, signals);
  return out;
}
