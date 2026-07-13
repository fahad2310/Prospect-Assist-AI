# ProspectIQ — Design Spec

**IDBI Innovate 2026 · Track 02: Prospect Assist AI**
Intent & Capacity lead-intelligence platform for retail lending.

> Clean-room build for the competition. Synthetic data only. No proprietary/employer IP. Lender-agnostic by design.

---

## 1. Problem (Track 02, verbatim intent)

Retail lending relies on traditional metrics (CIBIL, declared income, employer tier) → **low conversions (~2–5%)** and **no insight into customer intent**. Need a data-driven approach that uses **transaction + behavioural** signals to find *eligible, genuinely-interested* prospects with *quantifiable repayment capacity*.

**Target outcome:** lead conversion **>30%** + **accurate real-income assessment** for prudent underwriting of Personal / Home / Mortgage / Auto loans.

### Sub-problems decoded
1. **Spray-and-pray targeting** — offers blasted to everyone; coarse filters.
2. **No intent signal** — the bank can't tell who is *about to* need a loan, though intent sits in its own transaction data.
3. **Declared ≠ actual income** — inflow patterns reveal true repayment capacity (under- or over-declared).
4. **No next-best-action** — good leads die without the right product/amount/channel/timing/pitch.

### Why >30% is real (the narrative)
You don't lift the *average* campaign to 30%. You **rank the whole base and contact only the top decile** where propensity × intent × capacity align — pre-approved and personalized. 3% average → 30%+ in the top decile. Proven with a **lift curve / precision@K** benchmark on labeled synthetic data.

---

## 2. Solution — three AI pillars fused into one Prospect Score

| Pillar | Question | Method |
|--------|----------|--------|
| **Propensity** | *Will* they take product X? | Gradient-boosted classifier on tenure, product holdings, balances, demographics, recency/frequency features |
| **Intent** | Are they *in-market now*? | NLP/LLM parsing of transaction narrations → life-event triggers (builder token → home; dealer down-payment → auto; competitor EMI → balance transfer; rent/tuition spikes) |
| **Capacity** | *Can* they repay? | Regression on salary-credit + recurring-inflow patterns → **inferred income** + confidence band; FOIR/DTI guardrail → pre-approved amount |

Fused → **Prospect Score (0–100)** per (customer × product), with **explainable reason codes** (SHAP-style contribution bars) and an **LLM-generated personalized pitch + Next-Best-Action** (product, amount, ROI, channel, best time).

### Unique / defensible features
- **Intent-from-narration NLP** — the hard-to-copy showpiece. Most teams submit a CIBIL-plus-declared-income scorecard; we read the customer's own money movements for life events.
- **True-income estimator** with confidence + declared-vs-inferred delta → directly answers the underwriting half.
- **FOIR guardrail** — responsible lending; caps pre-approved amount at inferred capacity (avoids over-lending).
- **Explainable reason codes** — banks/RBI need this; drives adoption.
- **Closed-loop lift** — conversion feedback retrains the model; analytics shows projected lift.
- **Next-Best-Action + live AI pitch** — turns a score into an action an RM/tele-caller executes.

---

## 3. Architecture

```
Synthetic banking data (customers, 6–12mo transactions, product holdings, true+declared income, convert labels)
        │
        ├─ Python offline: generate.py → dataset JSON ; train.py → weights + benchmark JSON (lift curve, precision@K, income MAE/R²)
        │
        ▼
Next.js (App Router, TS) on Vercel
  ├─ /lib/scoring.ts     transparent live scoring (mirrors trained weights) + reason codes
  ├─ /lib/intent.ts      intent taxonomy + narration matching (precomputed at data-gen; live re-parse optional)
  ├─ /api/pitch          Claude live personalized pitch (ANTHROPIC_API_KEY); graceful fallback to templated pitch
  ├─ RM Dashboard        ranked prospects, filters (product/score/intent), key columns
  ├─ Prospect Detail     score breakdown, transaction timeline w/ highlighted intent, inferred vs declared income, FOIR/eligibility, NBA + AI pitch
  └─ Analytics (CXO)     conversion funnel, lift curve (top decile → 30%+), income-accuracy chart, portfolio mix
```

**Design principle:** pluggable data adapter + config-driven products → not IDBI-hardcoded → transferable to any lender's first-party data.

---

## 4. Tech stack
- **Frontend/app:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, Recharts for charts. Deploy: **Vercel**.
- **AI:** Claude API (`@anthropic-ai/sdk`) for live intent parsing + pitch generation. Core experience works without a key (precomputed); live features light up with a key.
- **ML/offline:** Python + scikit-learn for the trained model + benchmark artifacts (justifies weights + Slide 11 numbers).
- **Data:** generated synthetic dataset (~500–2000 customers) baked into `public/data/`.

---

## 5. Deliverables (deck slide 13)
- Public **GitHub repo**
- **Deployed app** on Vercel (Final Product Link)
- **3-min demo video** (script provided)
- **15-slide submission deck** (IDBI palette: green `#02684F`, orange `#FF4D01`)

---

## 6. Benchmarking story (slide 11)
On labeled synthetic data: **lift curve** (contact top decile → conversion 30%+ vs ~4% base), **precision@K**, income-inference **MAE / R²**, and a responsible-lending check (FOIR distribution). Numbers produced by `train.py`, not hand-waved.

---

## 7. Scope for build session
Full push: build Next.js app + synthetic data + scoring + Claude features + charts → deploy to Vercel → then produce the 15-slide deck from real app screenshots + real benchmark numbers.
