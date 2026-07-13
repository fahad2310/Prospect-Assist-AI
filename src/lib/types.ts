// ProspectIQ — shared data contract
// Single source of truth for the synthetic dataset, the scoring engine, and the UI.

export type LoanProduct = "personal" | "home" | "auto" | "mortgage";

export const PRODUCTS: { id: LoanProduct; label: string; baseRoi: number; maxTenureMonths: number }[] = [
  { id: "personal", label: "Personal Loan", baseRoi: 12.5, maxTenureMonths: 60 },
  { id: "home", label: "Home Loan", baseRoi: 8.6, maxTenureMonths: 300 },
  { id: "auto", label: "Auto Loan", baseRoi: 9.4, maxTenureMonths: 84 },
  { id: "mortgage", label: "Mortgage / LAP", baseRoi: 10.2, maxTenureMonths: 180 },
];

export type Segment = "Salaried" | "Self-Employed" | "Professional";

export type TxnCategory =
  | "salary"
  | "rent"
  | "emi_competitor"
  | "upi_spend"
  | "utility"
  | "investment"
  | "tuition"
  | "builder_payment"
  | "auto_dealer"
  | "insurance"
  | "cash_deposit"
  | "other_income"
  | "shopping";

export interface Transaction {
  date: string; // ISO
  amount: number; // + credit, - debit
  category: TxnCategory;
  narration: string;
  merchant?: string;
}

export type IntentType =
  | "home_purchase"
  | "auto_purchase"
  | "balance_transfer"
  | "liquidity_need"
  | "income_growth"
  | "education_expense";

export interface IntentSignal {
  type: IntentType;
  label: string;
  product: LoanProduct;
  strength: number; // 0..1
  evidence: string; // human-readable, ties to a transaction
  detectedAt: string; // ISO
}

export interface ReasonCode {
  factor: string;
  contribution: number; // signed points contributed to the score
  direction: "up" | "down";
}

export interface ProductScore {
  product: LoanProduct;
  propensity: number; // 0..100
  intent: number; // 0..100
  capacity: number; // 0..100
  prospectScore: number; // 0..100 fused
  intentSignals: IntentSignal[];
  reasonCodes: ReasonCode[];
  inferredIncome: number; // monthly, INR
  incomeConfidence: number; // 0..1
  foir: number; // 0..1 (debt-to-income after proposed EMI)
  preApprovedAmount: number; // INR
  recommendedRoi: number; // %
  recommendedTenureMonths: number;
  recommendedChannel: "App Push" | "RM Call" | "Tele-calling" | "Email" | "Branch Visit";
  bestContactWindow: string; // e.g. "Weekday 6–8 PM"
  expectedEmi: number; // INR
  convertLabel: 0 | 1; // ground truth (for benchmark only, not shown as a feature)
}

export interface ExistingLoan {
  lender: string;
  type: LoanProduct;
  emi: number; // monthly INR
  outstanding: number; // INR
}

export interface Customer {
  id: string;
  name: string;
  age: number;
  gender: "M" | "F";
  city: string;
  segment: Segment;
  occupation: string;
  relationshipTenureMonths: number;
  productsHeld: string[]; // e.g. ["Savings", "Salary A/c", "Credit Card", "FD"]
  avgMonthlyBalance: number; // INR
  declaredIncome: number; // monthly INR (what the customer told the bank)
  trueIncome: number; // monthly INR (ground truth; hidden)
  cibil: number;
  transactions: Transaction[];
  scores: Record<LoanProduct, ProductScore>;
  topProduct: LoanProduct; // highest prospectScore
  topScore: number;
}

export interface LiftPoint {
  decile: number; // 1..10 (1 = highest score)
  contactedPct: number; // cumulative % of base contacted
  cumConversion: number; // cumulative conversion rate if you contact down to this decile
  decileConversion: number; // conversion within this decile
}

export interface Benchmark {
  generatedAt: string;
  nCustomers: number;
  baseConversion: number; // overall (spray-and-pray)
  topDecileConversion: number;
  liftCurve: LiftPoint[];
  precisionAtK: { k: number; precision: number }[];
  income: { mae: number; mape: number; r2: number };
  foirBuckets: { bucket: string; count: number }[];
  productMix: { product: LoanProduct; count: number; avgScore: number }[];
  auc: number;
}

export interface Dataset {
  customers: Customer[];
  benchmark: Benchmark;
}
