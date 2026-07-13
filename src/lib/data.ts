// Server-side data access. Reads the generated synthetic dataset once and caches in module scope.
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Customer, Benchmark, LoanProduct } from "./types";
import { expectedConversion } from "./scoring";

let _customers: Customer[] | null = null;
let _benchmark: Benchmark | null = null;

function load() {
  if (!_customers) {
    const dir = join(process.cwd(), "public", "data");
    _customers = JSON.parse(readFileSync(join(dir, "customers.json"), "utf-8")) as Customer[];
    _benchmark = JSON.parse(readFileSync(join(dir, "benchmark.json"), "utf-8")) as Benchmark;
  }
  return { customers: _customers!, benchmark: _benchmark! };
}

export function getBenchmark(): Benchmark {
  return load().benchmark;
}

export function getCustomer(id: string): Customer | undefined {
  return load().customers.find((c) => c.id === id);
}

export interface CustomerSummary {
  id: string;
  name: string;
  city: string;
  segment: Customer["segment"];
  age: number;
  topProduct: LoanProduct;
  topScore: number;
  propensity: number;
  intent: number;
  capacity: number;
  inferredIncome: number;
  declaredIncome: number;
  preApprovedAmount: number;
  recommendedChannel: string;
  topIntentLabel: string | null;
  pConvert: number; // expected conversion probability (for the campaign simulator)
}

// Lightweight rows for the dashboard table (no transaction payloads).
export function getSummaries(): CustomerSummary[] {
  return load()
    .customers.map((c) => {
      const s = c.scores[c.topProduct];
      return {
        id: c.id,
        name: c.name,
        city: c.city,
        segment: c.segment,
        age: c.age,
        topProduct: c.topProduct,
        topScore: c.topScore,
        propensity: s.propensity,
        intent: s.intent,
        capacity: s.capacity,
        inferredIncome: s.inferredIncome,
        declaredIncome: c.declaredIncome,
        preApprovedAmount: s.preApprovedAmount,
        recommendedChannel: s.recommendedChannel,
        topIntentLabel: s.intentSignals[0]?.label ?? null,
        pConvert: expectedConversion(c.topScore),
      };
    })
    .sort((a, b) => b.topScore - a.topScore);
}

export function getStats() {
  const { customers, benchmark } = load();
  const hot = customers.filter((c) => c.topScore >= 75).length;
  const withIntent = customers.filter((c) => c.scores[c.topProduct].intentSignals.length > 0).length;
  const pipeline = customers
    .filter((c) => c.topScore >= 55)
    .reduce((a, c) => a + c.scores[c.topProduct].preApprovedAmount, 0);
  return {
    total: customers.length,
    hot,
    withIntent,
    pipeline,
    baseConversion: benchmark.baseConversion,
    topDecileConversion: benchmark.topDecileConversion,
    incomeR2: benchmark.income.r2,
    auc: benchmark.auc,
  };
}
