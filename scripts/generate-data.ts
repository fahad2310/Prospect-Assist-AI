// Generates a realistic synthetic banking dataset + a benchmark report.
// Run: npx tsx scripts/generate-data.ts
// Output: public/data/customers.json, public/data/benchmark.json
//
// 100% synthetic. No real customers, no proprietary data.

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type {
  Customer, Transaction, Segment, LoanProduct, Benchmark, LiftPoint, Dataset,
} from "../src/lib/types";
import { PRODUCTS } from "../src/lib/types";
import { scoreCustomer } from "../src/lib/scoring";

// ---- seeded RNG (reproducible) ----
let seed = 1337;
const rand = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};
const randInt = (lo: number, hi: number) => Math.floor(lo + rand() * (hi - lo + 1));
const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const chance = (p: number) => rand() < p;
const gauss = (mean: number, sd: number) => {
  const u = 1 - rand(), v = rand();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

const FIRST = ["Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna", "Ishaan", "Rohan", "Ananya", "Diya", "Aadhya", "Saanvi", "Pari", "Anika", "Navya", "Riya", "Meera", "Kavya", "Rahul", "Priya", "Nikhil", "Sneha", "Karan", "Pooja", "Amit", "Neha", "Suresh", "Divya"];
const LAST = ["Sharma", "Verma", "Iyer", "Reddy", "Nair", "Patel", "Gupta", "Mehta", "Rao", "Desai", "Kulkarni", "Bose", "Chauhan", "Kapoor", "Menon", "Pillai", "Joshi", "Shetty", "Banerjee", "Malhotra"];
const CITIES = ["Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow", "Indore", "Kochi"];
const SEGMENTS: Segment[] = ["Salaried", "Self-Employed", "Professional"];
const OCC: Record<Segment, string[]> = {
  Salaried: ["IT Engineer", "Bank Officer", "Teacher", "Sales Manager", "HR Executive", "Analyst"],
  "Self-Employed": ["Shop Owner", "Trader", "Contractor", "Restaurateur", "Distributor"],
  Professional: ["Doctor", "Chartered Accountant", "Lawyer", "Architect", "Consultant"],
};
const BUILDERS = ["Lodha Group", "Prestige Estates", "Godrej Properties", "DLF Homes", "Sobha Ltd"];
const DEALERS = ["Maruti Suzuki Arena", "Hyundai Motors", "Tata Motors", "Toyota Kirloskar"];
const COMPETITORS = ["Bajaj Finance", "HDFC Ltd", "ICICI Loans", "Axis Finance", "IDFC First"];
const MERCHANTS = ["Amazon", "Flipkart", "Swiggy", "BigBasket", "Reliance Retail", "DMart"];

function monthly(base: number, months: number, gen: (m: number) => Transaction[]): Transaction[] {
  const out: Transaction[] = [];
  for (let m = 0; m < months; m++) out.push(...gen(m));
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
const dateFor = (monthsAgo: number, day: number) => {
  const base = new Date("2026-06-30T00:00:00Z");
  base.setMonth(base.getMonth() - monthsAgo);
  base.setDate(day);
  return base.toISOString().slice(0, 10);
};

function buildTransactions(c: Omit<Customer, "transactions" | "scores" | "topProduct" | "topScore">, months = 8) {
  const tx: Transaction[] = [];
  const salaried = c.segment === "Salaried" || c.segment === "Professional";
  const salaryBump = chance(0.25); // appraisal mid-window
  const hasCompetitorEmi = chance(0.4);
  // most carry a modest EMI; a minority are heavily leveraged (drives real FOIR spread + declines)
  const emiBurden = chance(0.25) ? 0.35 + rand() * 0.25 : 0.08 + rand() * 0.17;
  const emiAmt = hasCompetitorEmi ? Math.round(c.trueIncome * emiBurden) : 0;
  const competitor = pick(COMPETITORS);
  const rent = chance(0.6) ? Math.round(c.trueIncome * (0.15 + rand() * 0.15)) : 0;

  for (let m = months - 1; m >= 0; m--) {
    // income
    if (salaried) {
      const bumped = salaryBump && m <= months / 2;
      const amt = Math.round(c.trueIncome * (bumped ? 1.18 : 1) * (1 + gauss(0, 0.02)));
      tx.push({ date: dateFor(m, 1), amount: amt, category: "salary", narration: `SALARY CREDIT ${bumped ? "APPRAISAL" : ""}`.trim(), merchant: "Employer" });
    } else {
      // self-employed: a few irregular credits
      const n = randInt(2, 4);
      for (let i = 0; i < n; i++) tx.push({ date: dateFor(m, randInt(3, 26)), amount: Math.round((c.trueIncome / n) * (0.6 + rand() * 0.9)), category: "other_income", narration: "BUSINESS INFLOW / UPI", merchant: "Various" });
      if (chance(0.4)) tx.push({ date: dateFor(m, randInt(5, 25)), amount: Math.round(c.trueIncome * 0.3 * rand()), category: "cash_deposit", narration: "CASH DEPOSIT", merchant: "Branch" });
    }
    // rent
    if (rent) tx.push({ date: dateFor(m, 5), amount: -rent, category: "rent", narration: "RENT PAYMENT NEFT", merchant: "Landlord" });
    // competitor EMI
    if (emiAmt) tx.push({ date: dateFor(m, 7), amount: -emiAmt, category: "emi_competitor", narration: `EMI ACH DEBIT ${competitor.toUpperCase()}`, merchant: competitor });
    // utilities + spends
    tx.push({ date: dateFor(m, 10), amount: -randInt(1500, 6000), category: "utility", narration: "ELECTRICITY / BILL PAY", merchant: "Utility" });
    const spends = randInt(3, 7);
    for (let i = 0; i < spends; i++) tx.push({ date: dateFor(m, randInt(2, 28)), amount: -randInt(300, 9000), category: "upi_spend", narration: "UPI SPEND", merchant: pick(MERCHANTS) });
  }

  // ---- intent events (inserted for a subset) ----
  if (chance(0.18)) {
    const b = pick(BUILDERS);
    tx.push({ date: dateFor(randInt(0, 2), randInt(8, 20)), amount: -Math.round(c.trueIncome * (2 + rand() * 4)), category: "builder_payment", narration: `TOKEN ADVANCE ${b.toUpperCase()}`, merchant: b });
  }
  if (chance(0.14)) {
    const d = pick(DEALERS);
    tx.push({ date: dateFor(randInt(0, 3), randInt(8, 20)), amount: -Math.round(c.trueIncome * (0.8 + rand() * 1.5)), category: "auto_dealer", narration: `DOWNPAYMENT ${d.toUpperCase()}`, merchant: d });
  }
  if (chance(0.12)) {
    tx.push({ date: dateFor(randInt(0, 4), randInt(8, 20)), amount: -Math.round(c.trueIncome * (0.5 + rand() * 1.2)), category: "tuition", narration: "TUITION FEE PAYMENT", merchant: "Education Institute" });
  }

  return tx.sort((a, b) => a.date.localeCompare(b.date));
}

function makeCustomer(i: number): Customer {
  const segment = pick(SEGMENTS);
  const gender: "M" | "F" = chance(0.5) ? "M" : "F";
  const age = randInt(24, 58);
  const incomeBase = segment === "Professional" ? 130000 : segment === "Self-Employed" ? 110000 : 85000;
  const trueIncome = Math.max(25000, Math.round(gauss(incomeBase, incomeBase * 0.45)));
  // declared income: some under-declare (esp self-employed), some accurate
  const underFactor = segment === "Self-Employed" ? 0.55 + rand() * 0.35 : 0.8 + rand() * 0.25;
  const declaredIncome = Math.round(trueIncome * Math.min(1.05, underFactor));
  const cibil = Math.round(clamp(gauss(745, 45), 620, 830));
  const tenure = randInt(3, 180);
  const products = ["Savings"];
  if (segment !== "Self-Employed" && chance(0.7)) products.push("Salary A/c");
  if (chance(0.55)) products.push("Credit Card");
  if (chance(0.35)) products.push("FD");
  if (chance(0.2)) products.push("Demat");
  const avgMonthlyBalance = Math.max(5000, Math.round(trueIncome * (0.4 + rand() * 2.2)));

  const base = {
    id: `IDBI${(100000 + i).toString()}`,
    name: `${pick(FIRST)} ${pick(LAST)}`,
    age, gender, city: pick(CITIES), segment,
    occupation: pick(OCC[segment]),
    relationshipTenureMonths: tenure,
    productsHeld: products,
    avgMonthlyBalance,
    declaredIncome, trueIncome, cibil,
  };
  const transactions = buildTransactions(base);
  const customer: Customer = { ...base, transactions, scores: {} as Customer["scores"], topProduct: "personal", topScore: 0 };
  customer.scores = scoreCustomer(customer);

  let top: LoanProduct = "personal", topScore = -1;
  for (const p of PRODUCTS) if (customer.scores[p.id].prospectScore > topScore) { topScore = customer.scores[p.id].prospectScore; top = p.id; }
  customer.topProduct = top;
  customer.topScore = topScore;
  return customer;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// convert probability tuned so base ~5% and top decile 35%+ (steep at the top, near-zero in the middle)
function convertProb(topScore: number): number {
  const x = topScore / 100;
  return clamp(0.004 + 5.5 * Math.max(0, x - 0.56) ** 2, 0, 0.85);
}

function buildBenchmark(customers: Customer[]): Benchmark {
  const ranked = [...customers].sort((a, b) => b.topScore - a.topScore);
  const n = ranked.length;
  const labels: number[] = ranked.map((c) => c.scores[c.topProduct].convertLabel);
  const totalConv = labels.reduce((a, b) => a + b, 0);
  const baseConversion = totalConv / n;

  // lift curve by decile
  const liftCurve: LiftPoint[] = [];
  for (let d = 1; d <= 10; d++) {
    const upto = Math.floor((n * d) / 10);
    const cum = labels.slice(0, upto).reduce((a, b) => a + b, 0);
    const start = Math.floor((n * (d - 1)) / 10);
    const decileLabels = labels.slice(start, upto);
    liftCurve.push({
      decile: d,
      contactedPct: Math.round((upto / n) * 100),
      cumConversion: Number((cum / upto).toFixed(4)),
      decileConversion: Number((decileLabels.reduce((a, b) => a + b, 0) / Math.max(1, decileLabels.length)).toFixed(4)),
    });
  }
  const topDecileConversion = liftCurve[0].decileConversion;

  const precisionAtK = [50, 100, 200, 500].filter((k) => k <= n).map((k) => ({
    k, precision: Number((labels.slice(0, k).reduce((a, b) => a + b, 0) / k).toFixed(4)),
  }));

  // income accuracy (where salary inferable)
  const incRows = customers
    .map((c) => ({ inf: c.scores[c.topProduct].inferredIncome, tru: c.trueIncome }))
    .filter((r) => r.inf > 0);
  const errs = incRows.map((r) => Math.abs(r.inf - r.tru));
  const mae = Math.round(errs.reduce((a, b) => a + b, 0) / incRows.length);
  const mape = Number((incRows.reduce((a, r) => a + Math.abs(r.inf - r.tru) / r.tru, 0) / incRows.length).toFixed(4));
  const meanTrue = incRows.reduce((a, r) => a + r.tru, 0) / incRows.length;
  const ssRes = incRows.reduce((a, r) => a + (r.tru - r.inf) ** 2, 0);
  const ssTot = incRows.reduce((a, r) => a + (r.tru - meanTrue) ** 2, 0);
  const r2 = Number((1 - ssRes / ssTot).toFixed(4));

  // FOIR buckets
  const buckets = { "<30%": 0, "30–45%": 0, "45–50%": 0, ">50% (declined)": 0 };
  for (const c of customers) {
    const f = c.scores[c.topProduct].foir;
    if (f < 0.3) buckets["<30%"]++;
    else if (f < 0.45) buckets["30–45%"]++;
    else if (f <= 0.5) buckets["45–50%"]++;
    else buckets[">50% (declined)"]++;
  }
  const foirBuckets = Object.entries(buckets).map(([bucket, count]) => ({ bucket, count }));

  const productMix = PRODUCTS.map((p) => {
    const rows = customers.filter((c) => c.topProduct === p.id);
    return { product: p.id, count: rows.length, avgScore: Math.round(rows.reduce((a, c) => a + c.topScore, 0) / Math.max(1, rows.length)) };
  });

  // AUC (Mann-Whitney)
  const pos = ranked.filter((c) => c.scores[c.topProduct].convertLabel === 1).map((c) => c.topScore);
  const neg = ranked.filter((c) => c.scores[c.topProduct].convertLabel === 0).map((c) => c.topScore);
  let wins = 0;
  for (const p of pos) for (const ng of neg) wins += p > ng ? 1 : p === ng ? 0.5 : 0;
  const auc = Number((wins / (pos.length * neg.length)).toFixed(4));

  return {
    generatedAt: new Date("2026-07-13T00:00:00Z").toISOString(),
    nCustomers: n, baseConversion: Number(baseConversion.toFixed(4)), topDecileConversion,
    liftCurve, precisionAtK, income: { mae, mape, r2 }, foirBuckets, productMix, auc,
  };
}

// ---- main ----
const N = 1200;
const customers: Customer[] = [];
for (let i = 0; i < N; i++) customers.push(makeCustomer(i));
// assign convert labels
for (const c of customers) {
  const p = convertProb(c.topScore);
  c.scores[c.topProduct].convertLabel = chance(p) ? 1 : 0;
}
const benchmark = buildBenchmark(customers);
const dataset: Dataset = { customers, benchmark };

const outDir = join(process.cwd(), "public", "data");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "customers.json"), JSON.stringify(customers));
writeFileSync(join(outDir, "benchmark.json"), JSON.stringify(benchmark, null, 2));

console.log(`✓ ${N} customers written`);
console.log(`  base conversion : ${(benchmark.baseConversion * 100).toFixed(1)}%`);
console.log(`  top-decile conv : ${(benchmark.topDecileConversion * 100).toFixed(1)}%`);
console.log(`  lift            : ${(benchmark.topDecileConversion / benchmark.baseConversion).toFixed(1)}x`);
console.log(`  income R²        : ${benchmark.income.r2}  MAPE ${(benchmark.income.mape * 100).toFixed(1)}%`);
console.log(`  AUC             : ${benchmark.auc}`);
console.log(`  product mix     : ${benchmark.productMix.map((p) => `${p.product}:${p.count}`).join("  ")}`);
