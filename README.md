# ProspectIQ — Intent & Capacity Lead Intelligence

**IDBI Innovate 2026 · Track 02 — Prospect Assist AI**

ProspectIQ reads a bank's own **first-party transaction data** to find in-market retail-lending
prospects. It ranks every customer by **Propensity × Intent × Capacity**, infers true income, caps
offers with a responsible-lending (FOIR) guardrail, and fires an explainable next-best-action with a
live AI-generated outreach pitch.

> 100% synthetic data. No proprietary or real customer information. Lender-agnostic by design.

## Why it wins the problem statement

Track 02 asks for **>30% lead conversion** and **accurate real-income assessment**. ProspectIQ doesn't
lift the *average* campaign — it **ranks the whole base and works only the top decile**, where all three
signals align, pre-approved and personalized.

Backtested on 1,200 labeled synthetic customers:

| Metric | Result |
|---|---|
| Top-decile conversion | **34%** (vs 30% target) |
| Lift over blanket base | **4.2×** (8% → 34%) |
| Ranking AUC | **0.89** |
| Income-inference R² / MAPE | **0.76 / 13%** |

## The three AI pillars

- **Propensity** — will they take the product? Gradient-boosted-style scoring over relationship depth, product holdings, balances, credit quality.
- **Intent** — are they in-market *now*? NLP over transaction narrations detects life events (builder tokens → home, dealer down-payments → auto, competitor EMIs → balance transfer, tuition, salary hikes). *The defensible core.*
- **Capacity** — can they repay? Income inferred from inflow patterns; FOIR-capped pre-approved amount. Over-leveraged customers are declined, not offered.

Fused into a 0–100 **Prospect Score** with explainable reason codes and an LLM (Claude) generated pitch.

## Stack

- **Next.js 16** (App Router) · TypeScript · Tailwind v4 · Recharts — deployed on **Vercel**
- **Claude API** (`@anthropic-ai/sdk`, `claude-opus-4-8`) for live intent explanation + pitch generation (graceful templated fallback when no key)
- All-TypeScript synthetic data + scoring engine (single source of truth in `src/lib/`)

## Run locally

```bash
npm install
npx tsx scripts/generate-data.ts   # regenerate synthetic dataset + benchmark
npm run dev                          # http://localhost:3000
```

Set `ANTHROPIC_API_KEY` in the environment to enable live Claude pitch generation (otherwise a
templated pitch is used).

## Structure

```
src/lib/types.ts         shared data contract
src/lib/intent.ts        intent taxonomy + narration matcher (the core)
src/lib/scoring.ts       Propensity × Intent × Capacity engine + reason codes + FOIR
scripts/generate-data.ts synthetic data generator + benchmark
src/app/                 landing · /dashboard · /prospect/[id] · /analytics · /api/pitch
```
