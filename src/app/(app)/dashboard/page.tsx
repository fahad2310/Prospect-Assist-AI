import { getSummaries, getStats } from "@/lib/data";
import { ProspectTable } from "@/components/prospect-table";
import { Stat } from "@/components/ui";
import { inr, pct } from "@/lib/utils";

export const metadata = { title: "Prospect Queue · ProspectIQ" };

export default function DashboardPage() {
  const rows = getSummaries();
  const s = getStats();

  return (
    <div className="rise">
      <div className="mb-6">
        <div className="eyebrow">Retail Lending · Live Queue</div>
        <h1 className="display mt-1 text-3xl text-ink">Prospect Queue</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          {s.total.toLocaleString("en-IN")} first-party customers, ranked by Propensity × Intent × Capacity. Work
          the top of the queue — the model concentrates conversions where all three align.
        </p>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Hot leads (75+)" value={s.hot.toLocaleString("en-IN")} sub="RM-call priority" />
        <Stat label="In-market now" value={s.withIntent.toLocaleString("en-IN")} accent sub="Active intent signal detected" />
        <Stat label="Qualified pipeline" value={inr(s.pipeline, { compact: true })} sub="Pre-approved, score 55+" />
        <Stat label="Top-decile conversion" value={pct(s.topDecileConversion, 0)} sub={`vs ${pct(s.baseConversion, 0)} blanket base`} />
      </div>

      <ProspectTable rows={rows} />
    </div>
  );
}
