import { getBenchmark } from "@/lib/data";
import { Card, Stat } from "@/components/ui";
import { LiftCurveChart, DecileBars, ProductMixChart, FoirBars } from "@/components/charts";
import { inr, pct } from "@/lib/utils";

export const metadata = { title: "Performance · ProspectIQ" };

function ChartCard({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h2 className="font-semibold text-ink">{title}</h2>
        <p className="text-xs text-muted">{sub}</p>
      </div>
      {children}
    </Card>
  );
}

export default function AnalyticsPage() {
  const b = getBenchmark();
  const lift = b.topDecileConversion / b.baseConversion;

  return (
    <div className="rise">
      <div className="mb-6">
        <div className="eyebrow">Model Performance · Benchmark</div>
        <h1 className="display mt-1 text-3xl text-ink">Performance & Benchmarking</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Backtested on {b.nCustomers.toLocaleString("en-IN")} labeled synthetic customers. The model ranks the base
          so a fixed contact budget lands on the customers most likely to convert and able to repay.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Top-decile conversion" value={pct(b.topDecileConversion, 0)} accent sub="vs 30% target — beaten" />
        <Stat label="Conversion lift" value={`${lift.toFixed(1)}×`} sub={`over ${pct(b.baseConversion, 0)} blanket base`} />
        <Stat label="Ranking AUC" value={b.auc.toFixed(2)} sub="convert vs non-convert" />
        <Stat label="Income inference R²" value={b.income.r2.toFixed(2)} sub={`MAPE ${pct(b.income.mape, 0)}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Conversion lift curve"
          sub="Cumulative conversion as you work down the ranked queue vs contacting everyone."
        >
          <LiftCurveChart benchmark={b} />
          <p className="mt-3 text-xs text-ink-soft">
            Working only the <b className="text-forest">top decile</b> converts at{" "}
            <b className="text-forest">{pct(b.topDecileConversion, 0)}</b> — a <b>{lift.toFixed(1)}×</b> lift over the{" "}
            {pct(b.baseConversion, 0)} you'd get blanketing the whole base.
          </p>
        </ChartCard>

        <ChartCard title="Conversion by decile" sub="Where the conversions actually concentrate.">
          <DecileBars benchmark={b} />
          <p className="mt-3 text-xs text-ink-soft">
            The top three deciles carry the overwhelming majority of conversions — the basis for a{" "}
            <b>{pct(b.topDecileConversion, 0)}</b> top-decile hit rate.
          </p>
        </ChartCard>

        <ChartCard title="Recommended product mix" sub="Best-fit product across the ranked base.">
          <ProductMixChart benchmark={b} />
        </ChartCard>

        <ChartCard title="Responsible-lending guardrail (FOIR)" sub="Pre-approved amounts capped so FOIR stays ≤ 50%.">
          <FoirBars benchmark={b} />
          <p className="mt-3 text-xs text-ink-soft">
            Every offer is sized against <b>inferred</b> income, not declared — over-leverage cases (FOIR &gt; 50%) are
            flagged and declined, not offered.
          </p>
        </ChartCard>
      </div>
    </div>
  );
}
